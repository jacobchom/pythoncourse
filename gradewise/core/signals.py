from django.contrib.auth import get_user_model
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Profile


@receiver(post_save, sender=get_user_model())
def superuser_profile(sender, instance, created, **kwargs):
    """`createsuperuser` skips the sign-up form, so give that account a profile too."""
    if created and instance.is_superuser:
        Profile.objects.get_or_create(
            user=instance, defaults={"pseudonym": f"admin-{instance.pk}", "is_moderator": True, "is_reviewer": True})
