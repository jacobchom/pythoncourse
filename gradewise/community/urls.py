from django.urls import path

from . import views

urlpatterns = [
    path("", views.community, name="community"),
    path("share/<int:version_pk>/", views.share_new, name="share_new"),
    path("work/<int:pk>/", views.share, name="share"),
    path("work/<int:pk>/withdraw/", views.share_withdraw, name="share_withdraw"),
    path("comments/<int:pk>/helpful/", views.comment_helpful, name="comment_helpful"),
    path("comments/<int:pk>/delete/", views.comment_delete, name="comment_delete"),
    path("report/<str:kind>/<int:pk>/", views.report, name="report"),
    path("block/<int:pk>/", views.block, name="block"),
    path("unblock/<int:pk>/", views.unblock, name="unblock"),
    path("moderation/", views.moderation, name="moderation"),
    path("moderation/<str:kind>/<int:pk>/", views.moderate, name="moderate"),
]
