from django.contrib.auth import views as auth
from django.urls import path

from . import views
from .signin import LimitedPasswordChangeForm, SignInForm

urlpatterns = [
    path("", views.dashboard, name="dashboard"),
    path("signup/", views.signup, name="signup"),
    path("login/", auth.LoginView.as_view(authentication_form=SignInForm, redirect_authenticated_user=True), name="login"),
    path("logout/", auth.LogoutView.as_view(), name="logout"),
    path("subjects/", views.subjects, name="subjects"),
    path("subjects/add/", views.subject_edit, name="subject_add"),
    path("subjects/<int:pk>/", views.subject, name="subject"),
    path("subjects/<int:pk>/edit/", views.subject_edit, name="subject_edit"),
    path("subjects/<int:pk>/delete/", views.subject_delete, name="subject_delete"),
    path("topics/<int:pk>/", views.topic_rename, name="topic_rename"),
    path("topics/<int:pk>/delete/", views.topic_delete, name="topic_delete"),
    path("exams/<int:pk>/delete/", views.exam_delete, name="exam_delete"),
    path("account/", views.account, name="account"),
    path("account/export/", views.account_export, name="account_export"),
    path("account/delete/", views.account_delete, name="account_delete"),
    path("account/password/", auth.PasswordChangeView.as_view(
        form_class=LimitedPasswordChangeForm,
        success_url="/account/", template_name="form.html", extra_context={"title": "Change password"}),
        name="password_change"),
]
