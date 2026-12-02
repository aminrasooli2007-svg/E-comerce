from django.contrib import admin
from django.urls import include, path


urlpatterns = [
    path("admin/", admin.site.urls),

    # Products API
    path("api/products/", include("products.urls")),

    # Accounts API
    path("api/accounts/", include("accounts.urls")),
]