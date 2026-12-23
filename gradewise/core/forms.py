from django import forms
from django.contrib.auth import get_user_model
from django.contrib.auth.forms import UserCreationForm
from django.db import transaction

from .models import Exam, Profile, Subject


class DateInput(forms.DateInput):
    input_type = "date"

    def __init__(self, **kwargs):
        super().__init__(format="%Y-%m-%d", **kwargs)


class SignUpForm(UserCreationForm):
    # formfield() leaves out the model's validators, so the "no spaces" rule is passed in by hand.
    pseudonym = Profile._meta.get_field("pseudonym").formfield(
        validators=Profile._meta.get_field("pseudonym").validators)
    level = Profile._meta.get_field("level").formfield()
    old_enough = forms.BooleanField(label="I am 13 or over")

    class Meta:
        model = get_user_model()
        fields = ["username"]
        help_texts = {"username": "Only used to sign in. Other students never see it."}

    def clean_pseudonym(self):
        name = self.cleaned_data["pseudonym"]
        if Profile.objects.filter(pseudonym__iexact=name).exists():
            raise forms.ValidationError("That pseudonym is taken.")
        return name

    def clean(self):
        data = super().clean()
        if (data.get("username") or "").lower() == (data.get("pseudonym") or "").lower() != "":
            self.add_error("pseudonym", "Pick something different from your sign-in name.")
        return data

    @transaction.atomic
    def save(self, commit=True):
        user = super().save()
        Profile.objects.create(user=user, pseudonym=self.cleaned_data["pseudonym"], level=self.cleaned_data["level"])
        return user


class ProfileForm(forms.ModelForm):
    class Meta:
        model = Profile
        fields = ["level", "new_cards_per_day", "study_days_goal"]


class SubjectForm(forms.ModelForm):
    class Meta:
        model = Subject
        fields = ["name", "level", "board", "target_grade"]


class TopicsForm(forms.Form):
    names = forms.CharField(
        label="Add topics", help_text="One per line.", widget=forms.Textarea(attrs={"rows": 3}), max_length=5000)

    def clean_names(self):
        names = [n.strip() for n in self.cleaned_data["names"].splitlines() if n.strip()]
        if any(len(n) > 100 for n in names):
            raise forms.ValidationError("Keep each topic under 100 characters.")
        return names


class ExamForm(forms.ModelForm):
    class Meta:
        model = Exam
        fields = ["name", "date"]
        widgets = {"date": DateInput()}
        labels = {"name": "Paper or exam"}
