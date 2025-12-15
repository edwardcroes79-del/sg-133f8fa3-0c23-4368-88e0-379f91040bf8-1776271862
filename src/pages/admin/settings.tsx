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
import { Settings, Save, Building2, Bell, Users, Table2, Palette, Plus, Trash2, ListPlus, ArrowLeft, Globe, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";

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
  footer: {
    businessName: string;
    description: string;
    email: string;
    phone: string;
    address: string;
    socialMedia: {
      facebook?: string;
      twitter?: string;
      instagram?: string;
      linkedin?: string;
    };
    operatingHours: {
      [key: string]: { open: string; close: string; closed?: boolean };
    };
    footerLinks: {
      title: string;
      links: { label: string; url: string }[];
    }[];
  };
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
  sessionTimeout: 30,
  footer: {
    businessName: "Restaurant Name",
    description: "Experience exceptional dining with our finest cuisine and service.",
    email: "contact@restaurant.com",
    phone: "+1 (555) 123-4567",
    address: "123 Main Street, City, State 12345",
    socialMedia: {},
    operatingHours: {
      Monday: { open: "11:00", close: "22:00" },
      Tuesday: { open: "11:00", close: "22:00" },
      Wednesday: { open: "11:00", close: "22:00" },
      Thursday: { open: "11:00", close: "22:00" },
      Friday: { open: "11:00", close: "23:00" },
      Saturday: { open: "10:00", close: "23:00" },
      Sunday: { open: "10:00", close: "21:00" }
    },
    footerLinks: []
  }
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

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save to localStorage (backward compatibility)
      localStorage.setItem("system_settings", JSON.stringify(settings));
      localStorage.setItem("footer_settings", JSON.stringify(settings.footer));
      
      // Save request types to Supabase
      const { error } = await supabase
        .from("settings")
        .upsert({
          key: "request_types",
          value: settings.requestTypes
        }, {
          onConflict: "key"
        });

      if (error) {
        console.error("Error saving to Supabase:", error);
        toast({
          title: "Warning",
          description: "Settings saved locally but failed to sync with database.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Settings saved",
          description: "Your system preferences have been updated successfully.",
        });
      }
      
      setHasChanges(false);
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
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

  const updateFooter = (updates: Partial<SystemSettings["footer"]>) => {
    setSettings({
      ...settings,
      footer: { ...settings.footer, ...updates }
    });
    setHasChanges(true);
  };

  const updateFooterSocialMedia = (updates: Partial<SystemSettings["footer"]["socialMedia"]>) => {
    setSettings({
      ...settings,
      footer: {
        ...settings.footer,
        socialMedia: { ...settings.footer.socialMedia, ...updates }
      }
    });
    setHasChanges(true);
  };

  const updateOperatingHours = (day: string, hours: { open: string; close: string; closed?: boolean }) => {
    setSettings({
      ...settings,
      footer: {
        ...settings.footer,
        operatingHours: {
          ...settings.footer.operatingHours,
          [day]: hours
        }
      }
    });
    setHasChanges(true);
  };

  const addFooterLinkSection = () => {
    setSettings({
      ...settings,
      footer: {
        ...settings.footer,
        footerLinks: [
          ...settings.footer.footerLinks,
          { title: "New Section", links: [] }
        ]
      }
    });
    setHasChanges(true);
  };

  const updateFooterLinkSection = (index: number, updates: Partial<{ title: string; links: { label: string; url: string }[] }>) => {
    const newLinks = [...settings.footer.footerLinks];
    newLinks[index] = { ...newLinks[index], ...updates };
    setSettings({
      ...settings,
      footer: { ...settings.footer, footerLinks: newLinks }
    });
    setHasChanges(true);
  };

  const removeFooterLinkSection = (index: number) => {
    setSettings({
      ...settings,
      footer: {
        ...settings.footer,
        footerLinks: settings.footer.footerLinks.filter((_, i) => i !== index)
      }
    });
    setHasChanges(true);
  };

  const addLinkToSection = (sectionIndex: number) => {
    const newLinks = [...settings.footer.footerLinks];
    newLinks[sectionIndex].links.push({ label: "New Link", url: "#" });
    setSettings({
      ...settings,
      footer: { ...settings.footer, footerLinks: newLinks }
    });
    setHasChanges(true);
  };

  const updateLinkInSection = (sectionIndex: number, linkIndex: number, updates: Partial<{ label: string; url: string }>) => {
    const newLinks = [...settings.footer.footerLinks];
    newLinks[sectionIndex].links[linkIndex] = { ...newLinks[sectionIndex].links[linkIndex], ...updates };
    setSettings({
      ...settings,
      footer: { ...settings.footer, footerLinks: newLinks }
    });
    setHasChanges(true);
  };

  const removeLinkFromSection = (sectionIndex: number, linkIndex: number) => {
    const newLinks = [...settings.footer.footerLinks];
    newLinks[sectionIndex].links = newLinks[sectionIndex].links.filter((_, i) => i !== linkIndex);
    setSettings({
      ...settings,
      footer: { ...settings.footer, footerLinks: newLinks }
    });
    setHasChanges(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-pink-50/20">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <Button 
          variant="ghost" 
          onClick={() => router.push("/admin/dashboard")} 
          className="mb-6 hover:bg-white/50"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>
        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl shadow-lg">
              <Settings className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                System Settings
              </h1>
              <p className="text-slate-600 text-xs sm:text-sm">Configure your restaurant management system</p>
            </div>
          </div>
          
          {hasChanges && (
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-xl transition-all w-full sm:w-auto"
            >
              <Save className="w-4 h-4 mr-2" />
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          )}
        </div>

        <Tabs defaultValue="general" className="space-y-6">
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <TabsList className="bg-white/80 backdrop-blur-sm border border-slate-200 shadow-sm inline-flex w-full sm:w-auto min-w-max">
              <TabsTrigger 
                value="general" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white flex-shrink-0 text-xs sm:text-sm"
              >
                <Building2 className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
                <span className="hidden sm:inline">General</span>
              </TabsTrigger>
              <TabsTrigger 
                value="requests" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white flex-shrink-0 text-xs sm:text-sm"
              >
                <ListPlus className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
                <span className="hidden sm:inline">Requests</span>
              </TabsTrigger>
              <TabsTrigger 
                value="tables" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white flex-shrink-0 text-xs sm:text-sm"
              >
                <Table2 className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
                <span className="hidden sm:inline">Tables</span>
              </TabsTrigger>
              <TabsTrigger 
                value="notifications" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white flex-shrink-0 text-xs sm:text-sm"
              >
                <Bell className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
                <span className="hidden sm:inline">Alerts</span>
              </TabsTrigger>
              <TabsTrigger 
                value="branding" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white flex-shrink-0 text-xs sm:text-sm"
              >
                <Palette className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
                <span className="hidden sm:inline">Branding</span>
              </TabsTrigger>
              <TabsTrigger 
                value="footer" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white flex-shrink-0 text-xs sm:text-sm"
              >
                <Globe className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
                <span className="hidden sm:inline">Footer</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="general" className="space-y-6">
            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Building2 className="w-5 h-5 text-purple-600" />
                  Restaurant Information
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Basic information about your restaurant</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="restaurant-name" className="text-sm">Restaurant Name</Label>
                  <Input
                    id="restaurant-name"
                    value={settings.restaurantName}
                    onChange={(e) => updateSettings({ restaurantName: e.target.value })}
                    placeholder="Enter restaurant name"
                    className="border-slate-300 focus:border-purple-500 focus:ring-purple-500"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="restaurant-description" className="text-sm">Description</Label>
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
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Users className="w-5 h-5 text-purple-600" />
                  Staff Access
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Configure default staff authentication</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="default-password" className="text-sm">Default Staff Password</Label>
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
                  <Label htmlFor="session-timeout" className="text-sm">Session Timeout (minutes)</Label>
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
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <ListPlus className="w-5 h-5 text-purple-600" />
                  Custom Request Types
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Add and manage custom request types for your restaurant</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <h4 className="font-medium text-sm text-slate-600">Current Request Types</h4>
                  <div className="space-y-3">
                    {settings.requestTypes.map((requestType) => (
                      <div key={requestType.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200 hover:border-purple-300 transition-colors">
                        <div className="flex items-center gap-3 flex-1">
                          <span className="text-2xl flex-shrink-0">{requestType.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                              <Input
                                value={requestType.label}
                                onChange={(e) => updateRequestType(requestType.id, { label: e.target.value })}
                                className="border-slate-300 text-sm"
                                disabled={requestType.isDefault}
                              />
                              {requestType.isDefault && (
                                <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full whitespace-nowrap self-start sm:self-auto">Default</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-600">Enabled</span>
                            <Switch
                              checked={requestType.enabled}
                              onCheckedChange={(checked) => updateRequestType(requestType.id, { enabled: checked })}
                            />
                          </div>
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
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative">
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full sm:w-16 h-16 text-3xl p-0 border-2 hover:border-purple-500"
                            onClick={() => setShowIconPicker(!showIconPicker)}
                          >
                            {newRequestType.icon}
                          </Button>
                          {showIconPicker && (
                            <>
                              <div 
                                className="fixed inset-0 z-40 sm:hidden" 
                                onClick={() => setShowIconPicker(false)}
                              />
                              <div className="fixed inset-x-4 top-1/2 -translate-y-1/2 sm:absolute sm:inset-x-auto sm:top-full sm:left-0 sm:translate-y-0 sm:mt-2 p-4 sm:p-3 bg-white border-2 border-slate-200 rounded-lg shadow-xl z-50 grid grid-cols-5 sm:grid-cols-6 gap-3 sm:gap-2 max-h-[70vh] sm:max-h-none overflow-y-auto sm:max-w-xs">
                                {availableIcons.map((icon) => (
                                  <button
                                    key={icon}
                                    type="button"
                                    className="w-full aspect-square sm:w-10 sm:h-10 flex items-center justify-center text-3xl sm:text-2xl hover:bg-purple-100 active:bg-purple-200 rounded transition-colors touch-manipulation"
                                    onClick={() => {
                                      setNewRequestType({ ...newRequestType, icon });
                                      setShowIconPicker(false);
                                    }}
                                  >
                                    {icon}
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                        <Input
                          value={newRequestType.label}
                          onChange={(e) => setNewRequestType({ ...newRequestType, label: e.target.value })}
                          placeholder="e.g., Extra Napkins, Menu..."
                          className="border-slate-300 focus:border-purple-500 text-sm flex-1"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addCustomRequestType();
                            }
                          }}
                        />
                      </div>
                      <Button
                        onClick={addCustomRequestType}
                        className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white w-full"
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
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Table2 className="w-5 h-5 text-purple-600" />
                  Table Configuration
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Manage table settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="table-count" className="text-sm">Number of Tables</Label>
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
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Bell className="w-5 h-5 text-purple-600" />
                  Notification Preferences
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Configure how staff receive notifications</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div>
                    <p className="font-medium text-sm">Sound Notifications</p>
                    <p className="text-xs sm:text-sm text-slate-600">Play sound when new requests arrive</p>
                  </div>
                  <Switch
                    checked={settings.notifications.soundEnabled}
                    onCheckedChange={(checked) => updateNotifications({ soundEnabled: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div>
                    <p className="font-medium text-sm">Push Notifications</p>
                    <p className="text-xs sm:text-sm text-slate-600">Browser push notifications for new requests</p>
                  </div>
                  <Switch
                    checked={settings.notifications.pushEnabled}
                    onCheckedChange={(checked) => updateNotifications({ pushEnabled: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div>
                    <p className="font-medium text-sm">Email Notifications</p>
                    <p className="text-xs sm:text-sm text-slate-600">Send email alerts for urgent requests</p>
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
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Palette className="w-5 h-5 text-purple-600" />
                  Brand Customization
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Customize colors and branding</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="primary-color" className="text-sm">Primary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="primary-color"
                        type="color"
                        value={settings.branding.primaryColor}
                        onChange={(e) => updateBranding({ primaryColor: e.target.value })}
                        className="w-16 sm:w-20 h-10 p-1 border-slate-300 flex-shrink-0"
                      />
                      <Input
                        value={settings.branding.primaryColor}
                        onChange={(e) => updateBranding({ primaryColor: e.target.value })}
                        className="flex-1 border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="secondary-color" className="text-sm">Secondary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="secondary-color"
                        type="color"
                        value={settings.branding.secondaryColor}
                        onChange={(e) => updateBranding({ secondaryColor: e.target.value })}
                        className="w-16 sm:w-20 h-10 p-1 border-slate-300 flex-shrink-0"
                      />
                      <Input
                        value={settings.branding.secondaryColor}
                        onChange={(e) => updateBranding({ secondaryColor: e.target.value })}
                        className="flex-1 border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="logo-url" className="text-sm">Logo URL</Label>
                  <Input
                    id="logo-url"
                    value={settings.branding.logoUrl}
                    onChange={(e) => updateBranding({ logoUrl: e.target.value })}
                    placeholder="https://example.com/logo.png"
                    className="border-slate-300 focus:border-purple-500 focus:ring-purple-500 text-sm"
                  />
                  <p className="text-xs text-slate-500">Optional: URL to your restaurant logo</p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-sm font-medium mb-3">Preview</p>
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg shadow-sm"
                      style={{ backgroundColor: settings.branding.primaryColor }}
                    />
                    <div 
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg shadow-sm"
                      style={{ backgroundColor: settings.branding.secondaryColor }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="footer" className="space-y-6">
            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Globe className="w-5 h-5 text-purple-600" />
                  Business Information
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Configure footer business details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="footer-business-name" className="text-sm">Business Name</Label>
                  <Input
                    id="footer-business-name"
                    value={settings.footer.businessName}
                    onChange={(e) => updateFooter({ businessName: e.target.value })}
                    placeholder="Your Restaurant Name"
                    className="border-slate-300 focus:border-purple-500"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="footer-description" className="text-sm">Description</Label>
                  <Textarea
                    id="footer-description"
                    value={settings.footer.description}
                    onChange={(e) => updateFooter({ description: e.target.value })}
                    placeholder="Brief description of your business"
                    rows={3}
                    className="border-slate-300 focus:border-purple-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="footer-email" className="text-sm">Email</Label>
                    <Input
                      id="footer-email"
                      type="email"
                      value={settings.footer.email}
                      onChange={(e) => updateFooter({ email: e.target.value })}
                      placeholder="contact@restaurant.com"
                      className="border-slate-300 focus:border-purple-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="footer-phone" className="text-sm">Phone</Label>
                    <Input
                      id="footer-phone"
                      type="tel"
                      value={settings.footer.phone}
                      onChange={(e) => updateFooter({ phone: e.target.value })}
                      placeholder="+1 (555) 123-4567"
                      className="border-slate-300 focus:border-purple-500"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="footer-address" className="text-sm">Address</Label>
                  <Textarea
                    id="footer-address"
                    value={settings.footer.address}
                    onChange={(e) => updateFooter({ address: e.target.value })}
                    placeholder="123 Main Street, City, State 12345"
                    rows={2}
                    className="border-slate-300 focus:border-purple-500"
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Globe className="w-5 h-5 text-purple-600" />
                  Social Media Links
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Add your social media profiles</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="facebook" className="text-sm">Facebook</Label>
                  <Input
                    id="facebook"
                    value={settings.footer.socialMedia.facebook || ""}
                    onChange={(e) => updateFooterSocialMedia({ facebook: e.target.value })}
                    placeholder="https://facebook.com/yourpage"
                    className="border-slate-300 focus:border-purple-500"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="twitter" className="text-sm">Twitter</Label>
                  <Input
                    id="twitter"
                    value={settings.footer.socialMedia.twitter || ""}
                    onChange={(e) => updateFooterSocialMedia({ twitter: e.target.value })}
                    placeholder="https://twitter.com/yourhandle"
                    className="border-slate-300 focus:border-purple-500"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="instagram" className="text-sm">Instagram</Label>
                  <Input
                    id="instagram"
                    value={settings.footer.socialMedia.instagram || ""}
                    onChange={(e) => updateFooterSocialMedia({ instagram: e.target.value })}
                    placeholder="https://instagram.com/yourprofile"
                    className="border-slate-300 focus:border-purple-500"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="linkedin" className="text-sm">LinkedIn</Label>
                  <Input
                    id="linkedin"
                    value={settings.footer.socialMedia.linkedin || ""}
                    onChange={(e) => updateFooterSocialMedia({ linkedin: e.target.value })}
                    placeholder="https://linkedin.com/company/yourcompany"
                    className="border-slate-300 focus:border-purple-500"
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Globe className="w-5 h-5 text-purple-600" />
                  Operating Hours
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Set your weekly schedule</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(settings.footer.operatingHours).map(([day, hours]) => (
                  <div key={day} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="w-full sm:w-24 font-medium text-sm">{day}</div>
                    <div className="flex items-center gap-2 flex-1">
                      <Input
                        type="time"
                        value={hours.open}
                        onChange={(e) => updateOperatingHours(day, { ...hours, open: e.target.value })}
                        disabled={hours.closed}
                        className="border-slate-300 text-sm"
                      />
                      <span className="text-slate-600">to</span>
                      <Input
                        type="time"
                        value={hours.close}
                        onChange={(e) => updateOperatingHours(day, { ...hours, close: e.target.value })}
                        disabled={hours.closed}
                        className="border-slate-300 text-sm"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={!hours.closed}
                        onCheckedChange={(checked) => updateOperatingHours(day, { ...hours, closed: !checked })}
                      />
                      <span className="text-xs text-slate-600 whitespace-nowrap">Open</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-shadow bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Globe className="w-5 h-5 text-purple-600" />
                  Footer Link Sections
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Add custom link sections to your footer</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {settings.footer.footerLinks.map((section, sectionIndex) => (
                  <div key={sectionIndex} className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-4">
                    <div className="flex items-center gap-3">
                      <Input
                        value={section.title}
                        onChange={(e) => updateFooterLinkSection(sectionIndex, { title: e.target.value })}
                        placeholder="Section Title"
                        className="flex-1 border-slate-300 text-sm font-medium"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFooterLinkSection(sectionIndex)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {section.links.map((link, linkIndex) => (
                        <div key={linkIndex} className="flex gap-2">
                          <Input
                            value={link.label}
                            onChange={(e) => updateLinkInSection(sectionIndex, linkIndex, { label: e.target.value })}
                            placeholder="Link Label"
                            className="flex-1 border-slate-300 text-sm"
                          />
                          <Input
                            value={link.url}
                            onChange={(e) => updateLinkInSection(sectionIndex, linkIndex, { url: e.target.value })}
                            placeholder="URL"
                            className="flex-1 border-slate-300 text-sm"
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeLinkFromSection(sectionIndex, linkIndex)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addLinkToSection(sectionIndex)}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Link
                    </Button>
                  </div>
                ))}

                <Button
                  onClick={addFooterLinkSection}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Link Section
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}