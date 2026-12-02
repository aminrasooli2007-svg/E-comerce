const data = await api.post("/accounts/login/", {
  email: normalizedEmail,
  password,
});

localStorage.setItem("nik-market-token", data.access);
localStorage.setItem("nik-market-refresh", data.refresh);

const userData = await api.get("/accounts/me/");

const user = {
  ...userData,
  role: userData.is_staff ? "admin" : "user",
};

login(user);

if (user.is_staff) {
  navigate("/admin", { replace: true });
} else {
  navigate("/", { replace: true });
}