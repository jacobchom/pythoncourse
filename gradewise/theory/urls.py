from django.urls import path

from . import views

urlpatterns = [
    path("", views.papers, name="papers"),
    path("add/", views.paper_edit, name="paper_add"),
    path("<int:pk>/", views.paper, name="paper"),
    path("<int:pk>/edit/", views.paper_edit, name="paper_edit"),
    path("<int:pk>/delete/", views.paper_delete, name="paper_delete"),
    path("questions/<int:pk>/edit/", views.question_edit, name="question_edit"),
    path("questions/<int:pk>/delete/", views.question_delete, name="question_delete"),
]
