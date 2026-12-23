from django.urls import path

from . import views

urlpatterns = [
    path("", views.projects, name="projects"),
    path("add/", views.project_edit, name="project_add"),
    path("<int:pk>/", views.project, name="project"),
    path("<int:pk>/edit/", views.project_edit, name="project_edit"),
    path("<int:pk>/delete/", views.project_delete, name="project_delete"),
    path("<int:pk>/handed-in/", views.project_hand_in, name="project_hand_in"),
    path("<str:kind>/<int:pk>/toggle/", views.step_toggle, name="step_toggle"),
    path("<str:kind>/<int:pk>/remove/", views.step_delete, name="step_delete"),
    path("versions/<int:pk>/delete/", views.version_delete, name="version_delete"),
    path("versions/<int:pk>/ai/", views.ai_feedback, name="ai_feedback"),
    path("files/<int:pk>/", views.file, name="file"),
]
