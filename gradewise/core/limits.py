"""How often something may be done. Counts live in the database, so every server process shares them."""
import ipaddress
import math
from datetime import timedelta

from django.conf import settings
from django.core.exceptions import ValidationError
from django.utils import timezone
from django.utils.crypto import salted_hmac

from .models import Attempt

MINUTES, HOUR, DAY = timedelta(minutes=15), timedelta(hours=1), timedelta(days=1)  # DAY is the longest allowed

# A whole class can share one address, so the limits per address are much looser than those per person.
RULES = {
    "signin_account_and_address": [(5, MINUTES)],
    "signin_account": [(20, HOUR)],
    "signin_address": [(60, MINUTES)],
    "password": [(5, MINUTES)],
    "signup": [(40, HOUR)],
    "share": [(5, DAY)],
    "comment": [(10, HOUR), (30, DAY)],
    "report": [(10, DAY)],
    "submit": [(5, DAY)],
    "flag": [(10, DAY)],
}


class Limited(ValidationError):
    def __init__(self, seconds):
        minutes = max(1, math.ceil(seconds / 60))
        amount, unit = (minutes, "minute") if minutes < 60 else (math.ceil(minutes / 60), "hour")
        super().__init__(f"You've done that too many times. Try again in about {amount} {unit}{'' if amount == 1 else 's'}.")


def hit(*checks):
    """Count one try against each (action, key), or raise Limited and count nothing. Returns the rows added."""
    now = timezone.now()
    Attempt.objects.filter(created__lt=now - DAY).delete()
    # Added before counting, so tries sent at the same moment can't all slip under the limit.
    rows = [Attempt.objects.create(action=action, key=_hide(key), created=now) for action, key in checks]
    waits = []
    for row in rows:
        for most, window in RULES[row.action]:
            recent = Attempt.objects.filter(action=row.action, key=row.key, created__gt=now - window)
            if recent.count() > most:
                waits.append((recent.earliest("created").created + window - now).total_seconds())
    if waits:
        forgive(rows)
        raise Limited(max(waits))
    return rows


def hit_user(action, user):
    return hit((action, f"user:{user.pk}"))


def forgive(rows):
    Attempt.objects.filter(pk__in=[row.pk for row in rows]).delete()


def forget(action, key):
    Attempt.objects.filter(action=action, key=_hide(key)).delete()


def _hide(key):
    """Usernames and addresses are never stored as typed."""
    return salted_hmac("core.limits", key, algorithm="sha256").hexdigest()


def address(request):
    """The visitor's address. X-Forwarded-For is only believed for the number of proxies we run."""
    found = request.META.get("REMOTE_ADDR", "")
    if settings.TRUSTED_PROXIES:
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")
        chain = [part.strip() for part in forwarded if part.strip()]
        if len(chain) >= settings.TRUSTED_PROXIES:
            found = chain[-settings.TRUSTED_PROXIES]
    try:
        ip = ipaddress.ip_address(found)
    except ValueError:
        return found
    # One home gets a whole IPv6 /64, so count it as one address.
    return str(ipaddress.ip_network((ip, 64), strict=False)) if ip.version == 6 else str(ip)
