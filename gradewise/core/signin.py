"""Forms that check a password, with a limit on wrong guesses."""
from django import forms
from django.contrib.admin.forms import AdminAuthenticationForm
from django.contrib.auth.forms import AuthenticationForm, PasswordChangeForm

from . import limits


class LimitedSignIn:
    def clean(self):
        username, password = self.cleaned_data.get("username"), self.cleaned_data.get("password")
        if not username or not password:
            return super().clean()
        name, address = username.casefold(), limits.address(self.request)
        both = f"{name}|{address}"
        rows = limits.hit(
            ("signin_account_and_address", both), ("signin_account", name), ("signin_address", address))
        cleaned = super().clean()  # raises if the password is wrong, which leaves the try counted
        limits.forgive(rows)
        limits.forget("signin_account_and_address", both)
        return cleaned


class SignInForm(LimitedSignIn, AuthenticationForm):
    pass


class AdminSignInForm(LimitedSignIn, AdminAuthenticationForm):
    pass


def check_password(user, password):
    """For someone already signed in. Raises Limited after too many wrong guesses."""
    rows = limits.hit_user("password", user)
    if not user.check_password(password):
        return False
    limits.forgive(rows)
    return True


class LimitedPasswordChangeForm(PasswordChangeForm):
    def clean_old_password(self):
        old = self.cleaned_data["old_password"]
        if not check_password(self.user, old):
            raise forms.ValidationError(self.error_messages["password_incorrect"], code="password_incorrect")
        return old
