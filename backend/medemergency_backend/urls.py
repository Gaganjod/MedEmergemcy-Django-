from django.contrib import admin
from django.urls import include, path

handler404 = "portal.template_views.custom_404_view"

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("", include("portal.urls")),
]
