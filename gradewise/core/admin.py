from django.contrib import admin

from .models import Profile


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    """Where an administrator appoints moderators and reviewers. Students' work is not listed here."""

    list_display = ["pseudonym", "level", "trusted", "suspended", "is_moderator", "is_reviewer"]
    list_filter = ["trusted", "suspended", "is_moderator", "is_reviewer"]
    search_fields = ["pseudonym"]
    readonly_fields = ["user"]

    def has_add_permission(self, request):
        return False
