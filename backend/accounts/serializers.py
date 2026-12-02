
from django.contrib.auth import authenticate, get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "name",
            "email",
            "is_staff",
        ]

    def get_name(self, obj):
        return obj.get_full_name() or obj.username


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8,
    )

    name = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
    )

    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "name",
            "password",
        ]

    def create(self, validated_data):
        name = validated_data.pop("name", "")
        password = validated_data.pop("password")

        user = User.objects.create_user(
            password=password,
            **validated_data,
        )

        if name:
            parts = name.strip().split(" ", 1)
            user.first_name = parts[0]
            if len(parts) > 1:
                user.last_name = parts[1]
            user.save()

        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs["email"].strip().lower()
        password = attrs["password"]

        user = User.objects.filter(email__iexact=email).first()

        if not user:
            raise serializers.ValidationError(
                {"detail": "ایمیل یا رمز عبور اشتباه است."}
            )

        authenticated_user = authenticate(
            username=user.get_username(),
            password=password,
        )

        if not authenticated_user:
            raise serializers.ValidationError(
                {"detail": "ایمیل یا رمز عبور اشتباه است."}
            )

        if not authenticated_user.is_active:
            raise serializers.ValidationError(
                {"detail": "این حساب غیرفعال است."}
            )

        refresh = RefreshToken.for_user(authenticated_user)

        return {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "user": UserSerializer(authenticated_user).data,
        }
