from django import forms

from .memorise import number
from .models import Card, CardContent

CONTENT_FIELDS = ["kind", "front", "back", "value", "unit", "source"]
CONTENT_WIDGETS = {"front": forms.Textarea(attrs={"rows": 2}), "back": forms.Textarea(attrs={"rows": 3})}


class CardContentForm(forms.ModelForm):
    """Rules shared by personal cards and library cards."""

    def clean(self):
        data = super().clean()
        if data.get("kind") == CardContent.STAT:
            if number(data.get("value") or "") is None:
                self.add_error("value", "Enter the number on its own, with the unit in its own box.")
        else:
            data["value"] = data["unit"] = ""
            if not (data.get("back") or "").strip():
                self.add_error("back", "Add the answer.")
        return data


class CardForm(CardContentForm):
    class Meta:
        model = Card
        fields = ["subject", "topic", *CONTENT_FIELDS]
        widgets = CONTENT_WIDGETS

    def __init__(self, *args, user, **kwargs):
        from core.models import Topic
        super().__init__(*args, **kwargs)
        self.fields["subject"].queryset = user.subjects.all()
        topics = Topic.objects.filter(subject__owner=user).select_related("subject").order_by("subject__name", "name")
        self.fields["topic"].queryset = topics
        self.fields["topic"].label_from_instance = lambda t: f"{t.subject}: {t}"
        self.fields["topic"].empty_label = "No topic"

    def clean(self):
        data = super().clean()
        if data.get("topic") and data.get("subject") and data["topic"].subject_id != data["subject"].pk:
            self.add_error("topic", "That topic belongs to a different subject.")
        return data
