from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("core.urls")),
    path("coursework/", include("coursework.urls")),
    path("papers/", include("theory.urls")),
    path("", include("cards.urls")),
    path("community/", include("community.urls")),
    path("library/", include("library.urls")),
]
