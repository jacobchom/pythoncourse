from django.urls import path

from . import views

urlpatterns = [
    path("", views.library, name="library"),
    path("add/", views.resource_edit, name="resource_add"),
    path("reviews/", views.reviews, name="reviews"),
    path("reviews/<int:pk>/", views.review, name="review_resource"),
    path("flags/<int:pk>/", views.flag_settle, name="flag_settle"),
    path("<int:pk>/", views.resource, name="resource"),
    path("<int:pk>/edit/", views.resource_edit, name="resource_edit"),
    path("<int:pk>/delete/", views.resource_delete, name="resource_delete"),
    path("<int:pk>/submit/", views.resource_submit, name="resource_submit"),
    path("<int:pk>/rate/", views.resource_rate, name="resource_rate"),
    path("<int:pk>/flag/", views.resource_flag, name="resource_flag"),
    path("<int:pk>/copy/", views.resource_copy, name="resource_copy"),
    path("<str:kind>/<int:pk>/remove/", views.part_delete, name="part_delete"),
]
