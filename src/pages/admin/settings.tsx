import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { isAuthenticated } from "@/lib/auth";
import { Settings, Save, Building2, Bell, Users, Table2, Palette, Plus, Trash2, ListPlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface RequestType {
  id: string;
  label: string;
  icon: string;
  enabled: boolean;
  isDefault: boolean;
}

interface SystemSettings {
  restaurantName: string;
  restaurantDescription: string;
  defaultStaffPassword: string;
  tableCount: number;
  requestTypes: RequestType[];
  notifications: {
    soundEnabled: boolean;
    pushEnabled: boolean;
    emailEnabled: boolean;
  };
  branding: {
    primaryColor: string;
    secondaryColor: string;
    logoUrl: string;
  };
  sessionTimeout: number;
}

const defaultSettings: SystemSettings = {
  restaurantName: "Restaurant App",
  restaurantDescription: "Professional restaurant service management",
  defaultStaffPassword: "staff123",
  tableCount: 20,
  requestTypes: [
    { id: "water", label: "Water", icon: "💧", enabled: true, isDefault: true },
    { id: "bill", label: "Bill", icon: "💳", enabled: true, isDefault: true },
    { id: "assistance", label: "Assistance", icon: "🔔", enabled: true, isDefault: true }
  ],
  notifications: {
    soundEnabled: true,
    pushEnabled: true,
    emailEnabled: false
  },
  branding: {
    primaryColor: "#4B0E4B",
    secondaryColor: "#E6C5B8",
    logoUrl: ""
  },
  sessionTimeout: 30
};

const availableIcons = [
  "🍽️", "🥤", "🍺", "🍷", "☕", "🍕", "🍔", "🍰", "🧂", "🔥",
  "❄️", "📋", "📝", "✅", "🔔", "💳", "💧", "🎵", "📱", "👨‍🍳",
  "🧹", "🚪", "🪑", "🛎️", "⏰", "🎉", "🎁", "📸", "🌡️", "💡"
];

export default function AdminSettingsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [settings, setSettings] = useState<SystemSettings>(defaultSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [newRequestType, setNewRequestType] = useState({ label: "", icon: "🍽️" });
  const [showIconPicker, setShowIconPicker] = useState(false);

  useEffect(() => {
    if (!isAuthenticated("super_admin")) {
      router.push("/admin/login");
      return;
    }

    const savedSettings = localStorage.getItem("system_settings");
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        // Ensure requestTypes is always an array
        const validatedSettings: SystemSettings = {
          ...defaultSettings,
          ...parsed,
          requestTypes: Array.isArray(parsed.requestTypes) 
            ? parsed.requestTypes 
            : defaultSettings.requestTypes
        };
        setSettings(validatedSettings);
      } catch (e) {
        console.error("Failed to load settings:", e);
        setSettings(defaultSettings);
      }
    }
  }, [router]);

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      localStorage.setItem("system_settings", JSON.stringify(settings));
      setHasChanges(false);
      setIsSaving(false);
      toast({
        title: "Settings saved",
        description: "Your system preferences have been updated successfully.",
      });
    }, 500);
  };

  const updateSettings = (updates: Partial<SystemSettings>) => {
    setSettings({ ...settings, ...updates });
    setHasChanges(true);
  };

  const updateRequestType = (id: string, updates: Partial<RequestType>) => {
    setSettings({
      ...settings,
      requestTypes: settings.requestTypes.map(rt => 
        rt.id === id ? { ...rt, ...updates } : rt
      )
    });
    setHasChanges(true);
  };

  const addCustomRequestType = () => {
    if (!newRequestType.label.trim()) {
      toast({
        title: "Error",
        description: "Please enter a label for the request type",
        variant: "destructive"
      });
      return;
    }

    const customId = `custom_${Date.now()}`;
    const newType: RequestType = {
      id: customId,
      label: newRequestType.label.trim(),
      icon: newRequestType.icon,
      enabled: true,
      isDefault: false
    };

    setSettings({
      ...settings,
      requestTypes: [...settings.requestTypes, newType]
    });
    setNewRequestType({ label: "", icon: "🍽️" });
    setHasChanges(true);
    toast({
      title: "Request type added",
      description: `"${newType.label}" has been added to available request types.`
    });
  };

  const removeRequestType = (id: string) => {
    setSettings({
      ...settings,
      requestTypes: settings.requestTypes.filter(rt => rt.id !== id)
    });
    setHasChanges(true);
    toast({
      title: "Request type removed",
      description: "The custom request type has been removed."
    });
  };

  const updateNotifications = (updates: Partial<SystemSettings["notifications"]>) => {
    setSettings({
      ...settings,
      notifications: { ...settings.notifications, ...updates }
    });
    setHasChanges(true);
  };

  const updateBranding = (updates: Partial<SystemSettings["branding"]>) => {
    setSettings({
      ...settings,
      branding: { ...settings.branding, ...updates }
    });
    setHasChanges(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-pink-50/20">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl shadow-lg">
              <Settings className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                System Settings
              </h1>
              <p className="text-slate-600 text-sm">Configure your restaurant management system</p>
            </div>
          </div>
          
          {hasChanges && (
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-xl transition-all"
            >
              <Save className="w-4 h-4 mr-2" />
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          )}
        </div>

        <Tabs defaultValue="general" className="space-y-6">
          <TabsList className="bg-white/80 backdrop-blur-sm border border-slate-200 shadow-sm">
            <TabsTrigger value="general" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white">
              <Building2 className="w-4 h-4 mr-2" />
              General
            </TabsTrigger>
            <TabsTrigger value="requests" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white">
              <ListPlus className="w-4 h-4 mr-2" />
              Request Types
            </TabsTrigger>
            <TabsTrigger value="tables" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white">
              <Table2 className="w-4 h-4 mr-2" />
              Tables
            </TabsTrigger>
            <TabsTrigger value="notifications" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white">
              <Bell className="w-4 h-4 mr-2" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="branding" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white">
              <Palette className="w-4 h-4 mr-2" />
              Branding
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6">
            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-purple-600" />
                  Restaurant Information
                </CardTitle>
                <CardDescription>Basic information about your restaurant</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="restaurant-name">Restaurant Name</Label>
                  <Input
                    id="restaurant-name"
                    value={settings.restaurantName}
                    onChange={(e) => updateSettings({ restaurantName: e.target.value })}
                    placeholder="Enter restaurant name"
                    className="border-slate-300 focus:border-purple-500 focus:ring-purple-500"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="restaurant-description">Description</Label>
                  <Textarea
                    id="restaurant-description"
                    value={settings.restaurantDescription}
                    onChange={(e) => updateSettings({ restaurantDescription: e.target.value })}
                    placeholder="Brief description of your restaurant"
                    rows={3}
                    className="border-slate-300 focus:border-purple-500 focus:ring-purple-500"
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-600" />
                  Staff Access
                </CardTitle>
                <CardDescription>Configure default staff authentication</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="default-password">Default Staff Password</Label>
                  <Input
                    id="default-password"
                    type="password"
                    value={settings.defaultStaffPassword}
                    onChange={(e) => updateSettings({ defaultStaffPassword: e.target.value })}
                    placeholder="Enter default password"
                    className="border-slate-300 focus:border-purple-500 focus:ring-purple-500"
                  />
                  <p className="text-xs text-slate-500">This password is used for new staff accounts</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="session-timeout">Session Timeout (minutes)</Label>
                  <Input
                    id="session-timeout"
                    type="number"
                    min="5"
                    max="120"
                    value={settings.sessionTimeout}
                    onChange={(e) => updateSettings({ sessionTimeout: parseInt(e.target.value) || 30 })}
                    className="border-slate-300 focus:border-purple-500 focus:ring-purple-500"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="requests" className="space-y-6">
            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListPlus className="w-5 h-5 text-purple-600" />
                  Custom Request Types
                </CardTitle>
                <CardDescription>Add and manage custom request types for your restaurant</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <h4 className="font-medium text-sm text-slate-600">Current Request Types</h4>
                  <div className="space-y-3">
                    {settings.requestTypes.map((requestType) => (
                      <div key={requestType.id} className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-200 hover:border-purple-300 transition-colors">
                        <div className="flex items-center gap-3 flex-1">
                          <span className="text-2xl">{requestType.icon}</span>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <Input
                                value={requestType.label}
                                onChange={(e) => updateRequestType(requestType.id, { label: e.target.value })}
                                className="max-w-xs border-slate-300"
                                disabled={requestType.isDefault}
                              />
                              {requestType.isDefault && (
                                <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">Default</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={requestType.enabled}
                            onCheckedChange={(checked) => updateRequestType(requestType.id, { enabled: checked })}
                          />
                          {!requestType.isDefault && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeRequestType(requestType.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-200">
                  <h4 className="font-medium text-sm text-slate-600 mb-4">Add New Request Type</h4>
                  <div className="space-y-4">
                    <div className="grid grid-cols-[auto_1fr_auto] gap-3">
                      <div className="relative">
                        <Button
                          type="button"
                          variant="outline"
                          className="w-16 h-16 text-3xl p-0 border-2 hover:border-purple-500"
                          onClick={() => setShowIconPicker(!showIconPicker)}
                        >
                          {newRequestType.icon}
                        </Button>
                        {showIconPicker && (
                          <div className="absolute top-full left-0 mt-2 p-3 bg-white border-2 border-slate-200 rounded-lg shadow-xl z-50 grid grid-cols-6 gap-2 max-w-xs">
                            {availableIcons.map((icon) => (
                              <button
                                key={icon}
                                type="button"
                                className="w-10 h-10 flex items-center justify-center text-2xl hover:bg-purple-100 rounded transition-colors"
                                onClick={() => {
                                  setNewRequestType({ ...newRequestType, icon });
                                  setShowIconPicker(false);
                                }}
                              >
                                {icon}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <Input
                        value={newRequestType.label}
                        onChange={(e) => setNewRequestType({ ...newRequestType, label: e.target.value })}
                        placeholder="e.g., Extra Napkins, Menu, Dessert Menu..."
                        className="border-slate-300 focus:border-purple-500"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addCustomRequestType();
                          }
                        }}
                      />
                      <Button
                        onClick={addCustomRequestType}
                        className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Type
                      </Button>
                    </div>
                    <p className="text-xs text-slate-500">
                      Click the icon to choose from available options. Custom request types can be enabled/disabled or removed at any time.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tables" className="space-y-6">
            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Table2 className="w-5 h-5 text-purple-600" />
                  Table Configuration
                </CardTitle>
                <CardDescription>Manage table settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="table-count">Number of Tables</Label>
                  <Input
                    id="table-count"
                    type="number"
                    min="1"
                    max="100"
                    value={settings.tableCount}
                    onChange={(e) => updateSettings({ tableCount: parseInt(e.target.value) || 1 })}
                    className="border-slate-300 focus:border-purple-500 focus:ring-purple-500"
                  />
                  <p className="text-xs text-slate-500">QR codes will be generated for this many tables</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6">
            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-purple-600" />
                  Notification Preferences
                </CardTitle>
                <CardDescription>Configure how staff receive notifications</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div>
                    <p className="font-medium">Sound Notifications</p>
                    <p className="text-sm text-slate-600">Play sound when new requests arrive</p>
                  </div>
                  <Switch
                    checked={settings.notifications.soundEnabled}
                    onCheckedChange={(checked) => updateNotifications({ soundEnabled: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div>
                    <p className="font-medium">Push Notifications</p>
                    <p className="text-sm text-slate-600">Browser push notifications for new requests</p>
                  </div>
                  <Switch
                    checked={settings.notifications.pushEnabled}
                    onCheckedChange={(checked) => updateNotifications({ pushEnabled: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div>
                    <p className="font-medium">Email Notifications</p>
                    <p className="text-sm text-slate-600">Send email alerts for urgent requests</p>
                  </div>
                  <Switch
                    checked={settings.notifications.emailEnabled}
                    onCheckedChange={(checked) => updateNotifications({ emailEnabled: checked })}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="branding" className="space-y-6">
            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-purple-600" />
                  Brand Customization
                </CardTitle>
                <CardDescription>Customize colors and branding</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="primary-color">Primary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="primary-color"
                        type="color"
                        value={settings.branding.primaryColor}
                        onChange={(e) => updateBranding({ primaryColor: e.target.value })}
                        className="w-20 h-10 p-1 border-slate-300"
                      />
                      <Input
                        value={settings.branding.primaryColor}
                        onChange={(e) => updateBranding({ primaryColor: e.target.value })}
                        className="flex-1 border-slate-300"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="secondary-color">Secondary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="secondary-color"
                        type="color"
                        value={settings.branding.secondaryColor}
                        onChange={(e) => updateBranding({ secondaryColor: e.target.value })}
                        className="w-20 h-10 p-1 border-slate-300"
                      />
                      <Input
                        value={settings.branding.secondaryColor}
                        onChange={(e) => updateBranding({ secondaryColor: e.target.value })}
                        className="flex-1 border-slate-300"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="logo-url">Logo URL</Label>
                  <Input
                    id="logo-url"
                    value={settings.branding.logoUrl}
                    onChange={(e) => updateBranding({ logoUrl: e.target.value })}
                    placeholder="https://example.com/logo.png"
                    className="border-slate-300 focus:border-purple-500 focus:ring-purple-500"
                  />
                  <p className="text-xs text-slate-500">Optional: URL to your restaurant logo</p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-sm font-medium mb-2">Preview</p>
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-20 h-20 rounded-lg"
                      style={{ backgroundColor: settings.branding.primaryColor }}
                    />
                    <div 
                      className="w-20 h-20 rounded-lg"
                      style={{ backgroundColor: settings.branding.secondaryColor }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
