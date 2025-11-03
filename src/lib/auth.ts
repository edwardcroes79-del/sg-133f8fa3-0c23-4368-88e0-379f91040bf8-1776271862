
export const STAFF_PASSWORD = "staff2024";

export const isStaffAuthenticated = (): boolean => {
  if (typeof window === "undefined") return false;
  const auth = localStorage.getItem("staff_auth");
  return auth === "authenticated";
};

export const authenticateStaff = (password: string): boolean => {
  if (password === STAFF_PASSWORD) {
    localStorage.setItem("staff_auth", "authenticated");
    return true;
  }
  return false;
};

export const logoutStaff = (): void => {
  localStorage.removeItem("staff_auth");
};
