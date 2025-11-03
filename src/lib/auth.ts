
// User roles
export type UserRole = "guest" | "staff" | "super_admin";

export interface User {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  createdAt: number;
}

// Default super admin credentials
const SUPER_ADMIN_USERNAME = "admin";
const SUPER_ADMIN_PASSWORD = "admin2024";

// Storage keys
const AUTH_KEY = "auth_session";
const USERS_KEY = "staff_users";

// Initialize default users
export const initializeUsers = (): void => {
  if (typeof window === "undefined") return;
  
  const existingUsers = localStorage.getItem(USERS_KEY);
  if (!existingUsers) {
    const defaultUsers: User[] = [
      {
        id: "super_admin_1",
        username: SUPER_ADMIN_USERNAME,
        password: SUPER_ADMIN_PASSWORD,
        role: "super_admin",
        createdAt: Date.now(),
      },
      {
        id: "staff_1",
        username: "staff",
        password: "staff2024",
        role: "staff",
        createdAt: Date.now(),
      },
    ];
    localStorage.setItem(USERS_KEY, JSON.stringify(defaultUsers));
  }
};

// Get all users
export const getUsers = (): User[] => {
  if (typeof window === "undefined") return [];
  const users = localStorage.getItem(USERS_KEY);
  return users ? JSON.parse(users) : [];
};

// Add new user (staff only, super admin can't be added)
export const addUser = (username: string, password: string): { success: boolean; error?: string } => {
  const users = getUsers();
  
  // Check if username already exists
  if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
    return { success: false, error: "Username already exists" };
  }
  
  // Validate password
  if (password.length < 6) {
    return { success: false, error: "Password must be at least 6 characters" };
  }
  
  const newUser: User = {
    id: `staff_${Date.now()}`,
    username,
    password,
    role: "staff",
    createdAt: Date.now(),
  };
  
  users.push(newUser);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  
  return { success: true };
};

// Remove user (can't remove super admin)
export const removeUser = (userId: string): { success: boolean; error?: string } => {
  const users = getUsers();
  const userToRemove = users.find(u => u.id === userId);
  
  if (!userToRemove) {
    return { success: false, error: "User not found" };
  }
  
  if (userToRemove.role === "super_admin") {
    return { success: false, error: "Cannot remove super admin" };
  }
  
  const updatedUsers = users.filter(u => u.id !== userId);
  localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
  
  return { success: true };
};

// Update user password
export const updateUserPassword = (userId: string, newPassword: string): { success: boolean; error?: string } => {
  const users = getUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  
  if (userIndex === -1) {
    return { success: false, error: "User not found" };
  }
  
  if (newPassword.length < 6) {
    return { success: false, error: "Password must be at least 6 characters" };
  }
  
  users[userIndex].password = newPassword;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  
  return { success: true };
};

// Get current session
export const getCurrentSession = (): { user: User; role: UserRole } | null => {
  if (typeof window === "undefined") return null;
  const session = localStorage.getItem(AUTH_KEY);
  return session ? JSON.parse(session) : null;
};

// Check if authenticated with specific role
export const isAuthenticated = (requiredRole?: UserRole): boolean => {
  const session = getCurrentSession();
  if (!session) return false;
  
  if (!requiredRole) return true;
  
  // Role hierarchy: super_admin > staff > guest
  if (requiredRole === "staff") {
    return session.role === "staff" || session.role === "super_admin";
  }
  
  if (requiredRole === "super_admin") {
    return session.role === "super_admin";
  }
  
  return true;
};

// Login user
export const login = (username: string, password: string, role: UserRole): { success: boolean; error?: string } => {
  initializeUsers();
  const users = getUsers();

  const user = users.find(
    u => u.username.toLowerCase() === username.toLowerCase() &&
         u.password === password
  );

  if (!user) {
    return { success: false, error: "Invalid credentials" };
  }

  // Role-based access control
  if (role === "super_admin" && user.role !== "super_admin") {
    return { success: false, error: "Access denied. Only super admins can log in here." };
  }
  if (role === "staff" && user.role !== "staff" && user.role !== "super_admin") {
      return { success: false, error: "Access denied. Only staff or admins can log in here." };
  }

  const session = { user, role: user.role };
  localStorage.setItem(AUTH_KEY, JSON.stringify(session));

  return { success: true };
};

// Logout
export const logout = (): void => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_KEY);
};

// Legacy function for backwards compatibility
export const isStaffAuthenticated = (): boolean => {
  return isAuthenticated("staff");
};

// Legacy function for backwards compatibility
export const authenticateStaff = (password: string): boolean => {
  const result = login("staff", password, "staff");
  return result.success;
};

// Legacy function for backwards compatibility
export const logoutStaff = (): void => {
  logout();
};
