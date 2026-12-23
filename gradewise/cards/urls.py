from django.urls import path

from . import views

urlpatterns = [
    path("cards/", views.cards, name="cards"),
    path("cards/add/", views.card_edit, name="card_add"),
    path("cards/from-question/<int:question_pk>/", views.card_edit, name="card_from_question"),
    path("cards/<int:pk>/edit/", views.card_edit, name="card_edit"),
    path("cards/<int:pk>/delete/", views.card_delete, name="card_delete"),
    path("cards/<int:pk>/history/", views.card_history, name="card_history"),
    path("memorise/", views.memorise, name="memorise"),
    path("review/", views.review, name="review"),
    path("review/<int:pk>/", views.review, name="review_card"),
    path("review/<int:pk>/check/", views.review_check, name="review_check"),
    path("review/<int:pk>/rate/", views.review_rate, name="review_rate"),
]
