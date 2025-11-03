
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Users, 
  UserPlus, 
  Trash2, 
  ArrowLeft, 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle,
  Key,
  User
} from "lucide-react";
import { Header } from "@/components/Header";
import { 
  isAuthenticated, 
  getUsers, 
  addUser, 
  removeUser, 
  type User as UserType 
} from "@/lib/auth";

export default function StaffManagementPage() {
  const router = useRouter();
  const [staff, setStaff] = useState<UserType[]>([]);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (!isAuthenticated("super_admin")) {
      router.push("/admin/login");
      return;
    }
    loadStaff();
  }, [router]);

  const loadStaff = () => {
    const allUsers = getUsers();
    setStaff(allUsers.filter(u => u.role === "staff"));
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsAdding(true);

    setTimeout(() => {
      const result = addUser(newUsername, newPassword);
      
      if (result.success) {
        setSuccess(`Staff member "${newUsername}" added successfully!`);
        setNewUsername("");
        setNewPassword("");
        loadStaff();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to add staff member");
      }
      setIsAdding(false);
    }, 500);
  };

  const handleRemoveStaff = (userId: string, username: string) => {
    if (!confirm(`Are you sure you want to remove staff member "${username}"?`)) {
      return;
    }

    const result = removeUser(userId);
    
    if (result.success) {
      setSuccess(`Staff member "${username}" removed successfully!`);
      loadStaff();
      setTimeout(() => setSuccess(""), 3000);
    } else {
      setError(result.error || "Failed to remove staff member");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Header />
      
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-indigo-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "1s" }}></div>
        <div className="absolute -bottom-8 left-1/2 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "2s" }}></div>
      </div>

      <div className="container relative z-10 mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6 flex items-center justify-between">
            <Button variant="ghost" onClick={() => router.push("/admin/dashboard")} className="hover:bg-white/50">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
            <Badge className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-0 px-4 py-2">
              <ShieldCheck className="w-4 h-4 mr-2" />
              Admin Access
            </Badge>
          </div>

          <Card className="mb-8 border-0 shadow-2xl overflow-hidden bg-white/95 backdrop-blur-sm">
            <div className="h-2 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>
            <CardHeader className="pb-6">
              <div className="flex items-center gap-4 mb-2">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <UserPlus className="w-7 h-7 text-white" />
                </div>
                <div>
                  <CardTitle className="text-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    Add New Staff Member
                  </CardTitle>
                  <CardDescription className="text-base text-gray-600 mt-1">
                    Create login credentials for new staff
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-6 pb-8">
              <form onSubmit={handleAddStaff} className="space-y-6">
                {error && (
                  <Alert className="bg-red-50 border-red-200">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-800">
                      {error}
                    </AlertDescription>
                  </Alert>
                )}
                
                {success && (
                  <Alert className="bg-green-50 border-green-200">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                      {success}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label htmlFor="username" className="text-base font-semibold text-gray-700">
                      Username
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input
                        id="username"
                        type="text"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        placeholder="Enter username"
                        className="h-14 pl-11 text-lg border-2 focus:border-blue-500 rounded-xl"
                        required
                        disabled={isAdding}
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="password" className="text-base font-semibold text-gray-700">
                      Password
                    </Label>
                    <div className="relative">
                      <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input
                        id="password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min. 6 characters"
                        className="h-14 pl-11 text-lg border-2 focus:border-blue-500 rounded-xl"
                        required
                        minLength={6}
                        disabled={isAdding}
                      />
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isAdding || !newUsername || !newPassword}
                  className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 hover:from-blue-600 hover:via-indigo-600 hover:to-purple-600 shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
                >
                  {isAdding ? (
                    <>
                      <UserPlus className="w-5 h-5 mr-2 animate-pulse" />
                      Adding Staff Member...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-5 h-5 mr-2" />
                      Add Staff Member
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-white/95 backdrop-blur-sm">
            <div className="h-2 bg-gradient-to-r from-blue-500 to-purple-500"></div>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-xl flex items-center justify-center shadow-md">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-2xl">Current Staff Members</CardTitle>
                  <CardDescription className="text-base">
                    {staff.length} staff account{staff.length !== 1 ? "s" : ""} active
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              {staff.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-xl font-semibold text-gray-900 mb-2">No staff members yet</p>
                  <p className="text-base text-gray-500">Add your first staff member using the form above</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {staff.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border-2 border-gray-200 hover:border-blue-300 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl flex items-center justify-center shadow-md">
                          <User className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-lg text-gray-900">{member.username}</p>
                          <p className="text-sm text-gray-600">
                            Added {new Date(member.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveStaff(member.id, member.username)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
