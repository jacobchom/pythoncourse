from django import forms

from core.forms import DateInput

from .models import Paper, Question


class PaperForm(forms.ModelForm):
    class Meta:
        model = Paper
        fields = ["subject", "board", "year", "series", "name", "url", "sat_on"]
        widgets = {"sat_on": DateInput()}

    def __init__(self, *args, user, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["subject"].queryset = user.subjects.all()


class QuestionForm(forms.ModelForm):
    class Meta:
        model = Question
        fields = ["number", "marks", "out_of", "topic", "error", "note"]
        widgets = {"note": forms.Textarea(attrs={"rows": 2})}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["topic"].queryset = self.instance.paper.subject.topics.all()
        self.fields["topic"].empty_label = "No topic"

    def clean(self):
        data = super().clean()
        marks, out_of = data.get("marks"), data.get("out_of")
        if marks is not None and out_of is not None:
            if marks > out_of:
                self.add_error("marks", "This can't be more than the marks available.")
            elif marks < out_of and not data.get("error"):
                self.add_error("error", "Say why you lost marks, so the pattern shows up later.")
            elif marks == out_of:
                data["error"] = ""
        return data
