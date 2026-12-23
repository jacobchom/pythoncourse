from django import forms
from django.db.models import Sum

from core.forms import DateInput
from core.uploads import ACCEPT, MAX_FILES, QUOTA_BYTES, clean_upload

from .models import Criterion, Feedback, Milestone, Project, VersionFile


class ProjectForm(forms.ModelForm):
    class Meta:
        model = Project
        fields = ["subject", "title", "kind", "deadline", "notes"]
        widgets = {"deadline": DateInput(), "notes": forms.Textarea(attrs={"rows": 3}), "kind": forms.RadioSelect}
        help_texts = {"kind": "If any of it could be handed in for marks, choose live NEA. "
                              "You can't change live NEA to practice later."}

    def __init__(self, *args, user, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["subject"].queryset = user.subjects.all()
        if not self.instance.pk:
            self.initial["subject"] = user.subjects.first()
        self.fields["kind"].choices = Project.KINDS  # no blank option

    def clean_kind(self):
        kind = self.cleaned_data["kind"]
        if self.instance.pk and self.initial.get("kind") == Project.LIVE and kind != Project.LIVE:
            raise forms.ValidationError("Live NEA can't be changed to practice.")
        return kind


class MilestoneForm(forms.ModelForm):
    class Meta:
        model = Milestone
        fields = ["title", "due"]
        widgets = {"due": DateInput()}


class CriterionForm(forms.ModelForm):
    class Meta:
        model = Criterion
        fields = ["text"]


class FeedbackForm(forms.ModelForm):
    source = forms.ChoiceField(label="Who from", choices=[("teacher", "Teacher"), ("self", "Me")])

    class Meta:
        model = Feedback
        fields = ["source", "text"]
        widgets = {"text": forms.Textarea(attrs={"rows": 2})}


class MultiFileInput(forms.ClearableFileInput):
    allow_multiple_selected = True


class MultiFileField(forms.FileField):
    widget = MultiFileInput(attrs={"accept": ACCEPT})

    def clean(self, data, initial=None):
        files = [super(MultiFileField, self).clean(f, initial) for f in (data or [None])]
        if len(files) > MAX_FILES:
            raise forms.ValidationError(f"Add at most {MAX_FILES} files at a time.")
        return [clean_upload(f) for f in files]


class VersionForm(forms.Form):
    files = MultiFileField(
        label="Photos or PDFs", help_text="JPEG, PNG, WebP or PDF, up to 10 MB each. Location data is removed.")
    note = forms.CharField(label="What changed?", max_length=300, required=False)

    def __init__(self, *args, user, **kwargs):
        super().__init__(*args, **kwargs)
        self.user = user

    def clean_files(self):
        files = self.cleaned_data["files"]
        used = VersionFile.objects.filter(version__project__owner=self.user).aggregate(n=Sum("size"))["n"] or 0
        if used + sum(f[0].size for f in files) > QUOTA_BYTES:
            raise forms.ValidationError("That would go over your 300 MB of storage. Delete an old version first.")
        return files
