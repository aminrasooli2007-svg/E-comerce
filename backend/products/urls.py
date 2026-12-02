from django.urls import path

from .views import ProductListView, ProductDetailView


app_name = "products"

urlpatterns = [
    # دریافت لیست محصولات
    path(
        "",
        ProductListView.as_view(),
        name="product-list",
    ),

    # دریافت جزئیات یک محصول
    path(
        "<int:pk>/",
        ProductDetailView.as_view(),
        name="product-detail",
    ),
]