import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  QrCode,
  Coffee,
  Upload,
  Plus,
  Edit,
  Trash2,
  Download,
  ArrowLeft,
  Moon,
  Sun,
  AlertTriangle,
  Wrench,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { useDarkMode } from "@/hooks/use-dark-mode";
import axios from "axios";
import api from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/auth/AuthProvider";

export default function Dashboard() {
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user, isLoading: isAuthLoading, logout, clearAuth } = useAuth();
  const isAuthenticated = Boolean(user);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    dishName: "",
    category: "",
    description: "",
    isChefSpecial: false,
    halfPrice: "",
    fullPrice: "",
  });
  const [editFormData, setEditFormData] = useState({
    dishName: "",
    category: "",
    description: "",
    isChefSpecial: false,
    halfPrice: "",
    fullPrice: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const navigate = useNavigate();

  // User profile data
  const [profileData, setProfileData] = useState({
    fullname: "",
    email: "",
    mobile: "",
  });

  // Delete account state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // Dark mode functionality
  const { isDarkMode, toggleDarkMode } = useDarkMode();

  // Selected item for editing
  const [selectedItem, setSelectedItem] = useState<any>(null);

  // Delete menu item confirmation state
  const [isDeleteItemModalOpen, setIsDeleteItemModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<any>(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);

  const categories = [
    "Starters",
    "Main Course",
    "Dessert",
    "Drinks",
    "Snacks",
    "Breakfast",
    "Coffee & Tea",
    "Beverages",
  ];

  interface CafeInfo {
    cafename: string;
    phoneNo: string;
    address: string;
    description: string;
    image: string;
  }

  const [cafeinfo, setCafeinfo] = useState<CafeInfo>({
    cafename: "",
    phoneNo: "",
    address: "",
    description: "",
    image: "",
  });

  const [isCafeCreated, setIsCafeCreated] = useState(false);
  const [isSavingCafe, setIsSavingCafe] = useState(false);
  const [qrImage, setQrImage] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [menuImages, setMenuImages] = useState<File[]>([]);
  const [editMenuImages, setEditMenuImages] = useState<File[]>([]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleEditInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleCategoryChange = (value: string) => {
    setFormData((prev) => ({ ...prev, category: value }));
    if (errors.category) {
      setErrors((prev) => ({ ...prev, category: "" }));
    }
  };

  const handleEditCategoryChange = (value: string) => {
    setEditFormData((prev) => ({ ...prev, category: value }));
    if (errors.category) {
      setErrors((prev) => ({ ...prev, category: "" }));
    }
  };

  const handleChefSpecialToggle = (checked: boolean) => {
    setFormData((prev) => ({ ...prev, isChefSpecial: checked }));
  };

  const handleEditChefSpecialToggle = (checked: boolean) => {
    setEditFormData((prev) => ({ ...prev, isChefSpecial: checked }));
  };

  const openEditModal = (item: any) => {
    setSelectedItem({ ...item, id: item._id });
    setEditFormData({
      dishName: item.dishName,
      category: item.category,
      description: item.description || "",
      halfPrice: item.halfPrice ?? "",
      fullPrice: item.fullPrice ?? "",
      isChefSpecial: item.isChefSpecial || false,
    });
    setEditMenuImages([]);
    setErrors({});
    setIsEditModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isCafeCreated) {
      toast.error("Please save your café information first.");
      return;
    }

    // Basic frontend validation
    if (!formData.dishName.trim() || !formData.category) {
      toast.error("Please fill all required fields.");
      return;
    }

    // Validate half/full prices
    if (!formData.halfPrice && !formData.fullPrice) {
      toast.error("At least one price (Half or Full) is required.");
      return;
    }

    if (formData.halfPrice) {
      const numHalf = Number(formData.halfPrice);
      if (isNaN(numHalf) || numHalf <= 0) {
        toast.error("Half price must be a valid number.");
        return;
      }
    }

    if (formData.fullPrice) {
      const numFull = Number(formData.fullPrice);
      if (isNaN(numFull) || numFull <= 0) {
        toast.error("Full price must be a valid number.");
        return;
      }
    }

    if (menuImages.length > 5) {
      toast.error("Maximum 5 images allowed.");
      return;
    }
    for (const file of menuImages) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`Image ${file.name} exceeds 5MB`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload: any = {
        dishName: formData.dishName.trim(),
        category: formData.category,
        description: formData.description,
        isChefSpecial: formData.isChefSpecial,
        halfPrice: formData.halfPrice ? Number(formData.halfPrice) : undefined,
        fullPrice: formData.fullPrice ? Number(formData.fullPrice) : undefined,
      };

      const response = await api.post("/menu/", payload);
      const newItemId = response.data.menu?._id;

      // Upload images separately if any were selected
      if (newItemId && menuImages.length > 0) {
        const imgForm = new FormData();
        menuImages.forEach((file) => imgForm.append("images", file));
        await api.post(`/menu/upload-images/${newItemId}`, imgForm);
      }

      await fetchMenuItems();
      resetForm();
      setMenuImages([]);
      toast.success("Menu item added successfully!");
      setIsAddModalOpen(false);
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response?.data?.errors) {
        const messages = error.response.data.errors
          .map((e: any) => e.msg)
          .join("\n");
        toast.error("Validation failed:\n" + messages);
      } else if (axios.isAxiosError(error) && error.response?.data?.message) {
        toast.error("Error: " + error.response.data.message);
      } else {
        toast.error("Something went wrong!");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    const newErrors: Record<string, string> = {};

    // Validate form inputs
    if (!editFormData.dishName?.trim()) {
      newErrors.dishName = "Dish name is required";
    }

    if (!editFormData.category) {
      newErrors.category = "Category is required";
    }

    // Half/Full price validation
    if (
      (!editFormData.halfPrice && !editFormData.fullPrice) ||
      (editFormData.halfPrice?.toString().trim() === "" &&
        editFormData.fullPrice?.toString().trim() === "")
    ) {
      newErrors.price = "At least one price (Half or Full) is required";
    } else {
      if (editFormData.halfPrice) {
        if (
          isNaN(Number(editFormData.halfPrice)) ||
          Number(editFormData.halfPrice) <= 0
        ) {
          newErrors.halfPrice = "Please enter a valid half price";
        }
      }
      if (editFormData.fullPrice) {
        if (
          isNaN(Number(editFormData.fullPrice)) ||
          Number(editFormData.fullPrice) <= 0
        ) {
          newErrors.fullPrice = "Please enter a valid full price";
        }
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const menuId = selectedItem._id || selectedItem.id;
    if (!menuId) {
      toast.error("Menu item ID is missing. Cannot update.");
      return;
    }

    if (editMenuImages.length > 5) {
      toast.error("Maximum 5 images allowed.");
      return;
    }
    for (const file of editMenuImages) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`Image ${file.name} exceeds 5MB`);
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const halfPriceStr = editFormData.halfPrice?.toString().trim() ?? "";
      const fullPriceStr = editFormData.fullPrice?.toString().trim() ?? "";

      const payload: any = {
        dishName: editFormData.dishName.trim(),
        category: editFormData.category,
        description: editFormData.description,
        halfPrice: halfPriceStr !== "" ? Number(halfPriceStr) : null,
        fullPrice: fullPriceStr !== "" ? Number(fullPriceStr) : null,
        isChefSpecial: editFormData.isChefSpecial === true,
      };

      const response = await api.put(`/menu/${menuId}`, payload);

      // Upload images separately if any were selected
      if (editMenuImages.length > 0) {
        const imgForm = new FormData();
        editMenuImages.forEach((file) => imgForm.append("images", file));
        await api.post(`/menu/upload-images/${menuId}`, imgForm);
      }

      await fetchMenuItems();
      setEditMenuImages([]);

      if (response.status === 200) {
        toast.success("Menu item updated successfully!");
        setIsEditModalOpen(false);
      } else {
        toast.error("Failed to update menu item. Please try again.");
      }
    } catch (error: any) {
      console.error("Error updating menu item:", error);
      if (axios.isAxiosError(error)) {
        const errorMessage = error.response?.data?.message || error.message;
        toast.error(`Update failed: ${errorMessage}`);
      } else {
        toast.error("An unexpected error occurred while updating the menu item");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      dishName: "",
      category: "",
      description: "",
      halfPrice: "",
      fullPrice: "",
      isChefSpecial: false,
    });
    setErrors({});
  };

  // Delete menu item handlers
  const openDeleteModal = (item: any) => {
    setItemToDelete(item);
    setIsDeleteItemModalOpen(true);
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;

    setIsDeletingItem(true);

    try {
      const response = await api.delete(`/menu/${itemToDelete._id}`);

      if (response.status === 200) {
        setMenuItems((prevItems) =>
          prevItems.filter((item) => item._id !== itemToDelete._id),
        );
        setIsDeleteItemModalOpen(false);
        setItemToDelete(null);
        toast.success(`"${itemToDelete.dishName}" has been deleted successfully!`);
      }
    } catch (error) {
      console.error("Error deleting menu item:", error);
      if (axios.isAxiosError(error)) {
        toast.error(error.response?.data?.message || "Failed to delete menu item");
      } else {
        toast.error("An unexpected error occurred while deleting the menu item");
      }
    } finally {
      setIsDeletingItem(false);
    }
  };

  // Delete account handler
  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);

    try {
      const response = await api.delete("/users/delete");

      if (response.status === 200) {
        clearAuth();
        toast.success("Your account has been deleted successfully!");
        navigate("/");
      } else {
        toast.error("Failed to delete account. Please try again.");
      }
    } catch (error: any) {
      console.error("Error deleting account:", error);
      toast.error(
        error?.response?.data?.message ||
          "An error occurred while deleting your account. Please try again.",
      );
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setCafeinfo((prev) => ({ ...prev, [name]: value }));
  };

  const signOutHandler = async () => {
    try {
      await logout();
      toast.success("You have been signed out successfully!");
    } catch (error) {
      toast.error("Unable to sign out. Please try again.");
      console.error("Error signing out:", error);
    }
  };

  const fetchMenuItems = useCallback(async () => {
    try {
      setLoading(true);
      const menuResponse = await api.get("/menu/my-menu");
      setMenuItems(menuResponse.data.menuItems || []);
      setError(null);
    } catch (error: any) {
      console.error("Error fetching menu:", error);

      if (error.response?.status === 401) {
        setError("Authentication failed. Please log in again.");
      } else if (error.response?.status === 404) {
        setMenuItems([]);
        setError(null);
      } else {
        setError(error.response?.data?.message || "Unable to load menu items.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchQRCode = useCallback(async () => {
    try {
      const res = await api.get("/cafe/generate-qr");
      if (res.data?.qrCode) {
        setQrImage(res.data.qrCode);
      }
    } catch (err) {
      console.error("Error fetching QR code:", err);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    const loadDashboardData = async () => {
      try {
        const profileRes = await api.get("/users/dashboard/profile");
        const fetchedUser = profileRes.data.safeUser ?? profileRes.data.user;
        if (fetchedUser) {
          setProfileData({
            fullname: fetchedUser.fullname || "",
            email: fetchedUser.email || "",
            mobile: fetchedUser.mobile || "",
          });
        }
      } catch (err) {
        console.error("Error fetching user profile:", err);
      }

      try {
        const cafeRes = await api.get("/cafe/showCafe");
        const cafe = cafeRes.data?.cafe;
        if (cafe) {
          const { cafename, phoneNo, address, description, image, qrCode } = cafe;
          setIsCafeCreated(true);
          setCafeinfo({
            cafename: cafename || "",
            phoneNo: phoneNo || "",
            address: address || "",
            description: description || "",
            image: image || "",
          });
          if (qrCode) {
            setQrImage(qrCode);
          } else {
            fetchQRCode();
          }
        }
      } catch (err: any) {
        if (err?.response?.status !== 404) {
          console.error("Error fetching cafe data:", err.message);
        }
        setIsCafeCreated(false);
      }

      await fetchMenuItems();
    };

    loadDashboardData();
  }, [isAuthLoading, isAuthenticated, fetchMenuItems, fetchQRCode]);

  const cafeInfoHandler = async () => {
    if (!cafeinfo.cafename.trim() || !cafeinfo.phoneNo.trim() || !cafeinfo.address.trim()) {
      toast.error("Café name, phone number, and address are required.");
      return;
    }

    if (cafeinfo.phoneNo.trim().length < 10 || cafeinfo.phoneNo.trim().length > 15) {
      toast.error("Phone number must be between 10 and 15 characters.");
      return;
    }

    if (logoFile && logoFile.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      return;
    }

    setIsSavingCafe(true);
    try {
      if (isCafeCreated) {
        const formData = new FormData();
        formData.append("cafename", cafeinfo.cafename.trim());
        formData.append("phoneNo", cafeinfo.phoneNo.trim());
        formData.append("address", cafeinfo.address.trim());
        formData.append("description", cafeinfo.description || "");
        if (logoFile) {
          formData.append("image", logoFile);
        }
        const res = await api.put("/cafe/updateCafe", formData);
        const updatedCafe = res.data?.cafe;
        if (updatedCafe) {
          setCafeinfo({
            cafename: updatedCafe.cafename || "",
            phoneNo: updatedCafe.phoneNo || "",
            address: updatedCafe.address || "",
            description: updatedCafe.description || "",
            image: updatedCafe.image || "",
          });
        }
        setLogoFile(null);
        toast.success("Cafe information updated successfully!");
      } else {
        const cafePayload = {
          cafename: cafeinfo.cafename.trim(),
          phoneNo: cafeinfo.phoneNo.trim(),
          address: cafeinfo.address.trim(),
          description: cafeinfo.description || "",
        };

        const createRes = await api.post("/cafe/createCafe", cafePayload);
        let savedCafe = createRes.data?.cafe;

        // Upload image separately if selected
        if (logoFile) {
          const imgForm = new FormData();
          imgForm.append("image", logoFile);
          const imgRes = await api.post("/cafe/upload-image", imgForm);
          if (imgRes.data?.cafe) {
            savedCafe = imgRes.data.cafe;
          }
        }

        if (savedCafe) {
          setCafeinfo({
            cafename: savedCafe.cafename || "",
            phoneNo: savedCafe.phoneNo || "",
            address: savedCafe.address || "",
            description: savedCafe.description || "",
            image: savedCafe.image || "",
          });
        }
        setLogoFile(null);
        setIsCafeCreated(true);
        await fetchMenuItems();
        await fetchQRCode();
        toast.success("Cafe information saved successfully!");
      }
    } catch (error: any) {
      console.error("Error saving cafe:", error.response?.data || error.message);
      toast.error(
        error.response?.data?.message ||
          error.response?.data?.errors?.[0]?.msg ||
          "Failed to save cafe information",
      );
    } finally {
      setIsSavingCafe(false);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Checking your session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-cream via-background to-accent dark:from-background dark:via-muted dark:to-background px-6 text-center transition-colors">
        {/* Wobbling Icon */}
        <motion.div
          animate={{ rotate: [0, -20, 20, -10, 10, 0] }}
          transition={{ repeat: Infinity, duration: 3 }}
          className="mb-4"
        >
          <Wrench className="text-orange-500 w-16 h-16" />
        </motion.div>

        {/* Main Title */}
        <h1 className="text-4xl font-bold text-foreground mb-2">
          {error ? "Oops, something broke!" : "Sign in required"}
        </h1>

        {/* Optional error message */}
        <p className="text-muted-foreground mb-6">
          {error || "Please sign in as a café owner to access your dashboard."}
        </p>

        {/* Action Buttons */}
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex flex-wrap justify-center gap-3"
        >
          <Link
            to="/"
            className="px-6 py-2 bg-primary text-primary-foreground rounded-lg shadow hover:bg-primary/90 transition"
          >
            Take Me Home
          </Link>
          <Link
            to="/signin"
            className="px-6 py-2 bg-muted text-foreground rounded-lg border hover:bg-muted/80 transition"
          >
            Login
          </Link>
        </motion.div>
      </div>
    );
  }

  if (loading)
    return (
      <div className="animate-pulse min-h-screen bg-gradient-to-b from-[#fff7e8] to-[#fdf6e3] p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-12">
          <div className="h-10 w-32 bg-gray-300 rounded" /> {/* Logo */}
          <div className="flex gap-4">
            <div className="h-6 w-20 bg-gray-300 rounded" />
            <div className="h-6 w-20 bg-gray-300 rounded" />
            <div className="h-6 w-10 bg-gray-300 rounded" />
            <div className="h-8 w-16 bg-gray-300 rounded" />
          </div>
        </div>

        {/* Main Title */}
        <div className="text-center space-y-4 mb-10">
          <div className="h-8 w-2/3 mx-auto bg-gray-300 rounded" />
          <div className="h-8 w-1/2 mx-auto bg-gray-300 rounded" />
          <div className="h-4 w-3/4 mx-auto bg-gray-200 rounded mt-4" />
        </div>

        {/* Buttons */}
        <div className="flex justify-center gap-4 mb-14">
          <div className="h-10 w-32 bg-gray-300 rounded" />
          <div className="h-10 w-36 bg-gray-300 rounded" />
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {[1, 2, 3].map((_, i) => (
            <div
              key={i}
              className="bg-white p-6 rounded-xl shadow-md space-y-4"
            >
              <div className="h-12 w-12 bg-gray-300 rounded-full mx-auto" />
              <div className="h-4 w-1/2 mx-auto bg-gray-300 rounded" />
              <div className="h-4 w-3/4 mx-auto bg-gray-200 rounded" />
              <div className="h-4 w-2/3 mx-auto bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
              >
                <Link to="/">
                  <ArrowLeft className="w-5 h-5" />
                </Link>
              </Button>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <QrCode className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-semibold text-foreground">
                  {cafeinfo.cafename || "Café Name"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Dark Mode Toggle */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleDarkMode}
                  className="h-9 w-9 p-0 hover:bg-accent hover:text-accent-foreground"
                  aria-label={
                    isDarkMode ? "Switch to light mode" : "Switch to dark mode"
                  }
                >
                  {isDarkMode ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </Button>
                <span className="hidden sm:inline text-sm text-muted-foreground">
                  {isDarkMode ? "Light" : "Dark"}
                </span>
              </div>

              <Button onClick={signOutHandler} variant="outline" size="sm">
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="cafe-info" className="space-y-6">
          <TabsList className="grid grid-cols-4 w-full max-w-lg">
            <TabsTrigger value="cafe-info">Café Info</TabsTrigger>
            <TabsTrigger value="menu">Menu</TabsTrigger>
            <TabsTrigger value="qr-code">QR Code</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          {/* Café Information Tab */}
          <TabsContent value="cafe-info" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Café Information</CardTitle>
                <CardDescription>
                  Update your café details and business information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="cafe-name">Café Name</Label>
                    <Input
                      id="cafename"
                      name="cafename"
                      value={cafeinfo.cafename}
                      onChange={handleChange}
                      placeholder="Your café name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="cafe-phone">Phone Number</Label>
                    <Input
                      id="phoneNo"
                      name="phoneNo"
                      value={cafeinfo.phoneNo}
                      onChange={handleChange}
                      placeholder="(555) 123-4567"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="cafe-address">Address</Label>
                  <Input
                    id="address"
                    name="address"
                    value={cafeinfo.address}
                    onChange={handleChange}
                    placeholder="123 Main Street, Anytown"
                  />
                </div>
                <div>
                  <Label htmlFor="cafe-description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={cafeinfo.description}
                    onChange={handleChange}
                    placeholder="Describe your café..."
                  />
                </div>
                <div>
                  <Label htmlFor="cafe-logo">Logo Upload (Max 5MB)</Label>
                  <div className="flex items-center gap-4 mt-2">
                    <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                      {logoFile ? (
                        <img src={URL.createObjectURL(logoFile)} alt="Preview" className="w-full h-full object-cover" />
                      ) : cafeinfo.image ? (
                        <img src={cafeinfo.image} alt="Current Image" className="w-full h-full object-cover" />
                      ) : (
                        <Coffee className="w-8 h-8 text-primary-foreground" />
                      )}
                    </div>
                    <div className="flex-1 max-w-xs">
                      <Input
                        id="cafe-logo"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            if (e.target.files[0].size > 5 * 1024 * 1024) {
                              toast.error("Image must be smaller than 5MB");
                              return;
                            }
                            setLogoFile(e.target.files[0]);
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button
                    onClick={cafeInfoHandler}
                    disabled={isSavingCafe}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    {isSavingCafe
                      ? "Saving..."
                      : isCafeCreated
                        ? "Update Cafe Information"
                        : "Save Cafe Information"}
                  </Button>
                  {isCafeCreated && (
                    <Button
                      asChild
                      variant="outline"
                      className="border-sage text-sage hover:bg-sage/10"
                    >
                      <Link to="/dashboard/qrcode">Generate QR Code</Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Menu Management Tab */}
          <TabsContent value="menu" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  Menu Management
                </h2>
                <p className="text-muted-foreground">
                  Add and manage your menu items
                </p>
              </div>
              {/* Add Item Modal */}
              <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
                <DialogTrigger asChild>
                  <Button
                    disabled={!isCafeCreated}
                    className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
                    onClick={() => setIsAddModalOpen(true)}
                  >
                    <Plus className="w-4 h-4" />
                    Add Item
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-bold">
                      Add New Menu Item
                    </DialogTitle>
                    <DialogDescription>
                      Fill in the details below to add a new item to your menu.
                    </DialogDescription>
                  </DialogHeader>

                  <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                    {/* Dish Name */}
                    <div className="space-y-2">
                      <Label htmlFor="dishName" className="text-sm font-medium">
                        Dish Name *
                      </Label>
                      <Input
                        id="dishName"
                        name="dishName"
                        type="text"
                        placeholder="e.g., Cappuccino, Caesar Salad"
                        value={formData.dishName}
                        onChange={handleInputChange}
                        className={`h-10 ${errors.dishName ? "border-destructive" : ""}`}
                      />
                      {errors.dishName && (
                        <p className="text-xs text-destructive">
                          {errors.dishName}
                        </p>
                      )}
                    </div>

                    {/* Category */}
                    <div className="space-y-2">
                      <Label htmlFor="category" className="text-sm font-medium">
                        Category *
                      </Label>
                      <Select
                        value={formData.category}
                        onValueChange={handleCategoryChange}
                      >
                        <SelectTrigger
                          className={`h-10 ${errors.category ? "border-destructive" : ""}`}
                        >
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.category && (
                        <p className="text-xs text-destructive">
                          {errors.category}
                        </p>
                      )}
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="description"
                        className="text-sm font-medium"
                      >
                        Description
                      </Label>
                      <Textarea
                        id="description"
                        name="description"
                        placeholder="Describe your dish..."
                        value={formData.description}
                        onChange={handleInputChange}
                        className="min-h-[80px] resize-none"
                      />
                    </div>

                    {/* Chef Special Toggle */}
                    <div className="flex items-center justify-between space-x-2 p-3 bg-accent/30 rounded-lg">
                      <div className="space-y-1">
                        <Label className="text-sm font-medium">
                          Chef Special
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Mark this item as chef's special recommendation
                        </p>
                      </div>
                      <Switch
                        checked={formData.isChefSpecial}
                        onCheckedChange={handleChefSpecialToggle}
                        className="data-[state=checked]:bg-coral"
                      />
                    </div>

                    {/* Half & Full Price */}
                    <div className="space-y-2">
                      <Label htmlFor="price" className="text-sm font-medium">
                        Price *
                      </Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                            ₹
                          </span>
                          <Input
                            name="halfPrice"
                            value={formData.halfPrice || ""}
                            onChange={handleInputChange}
                            placeholder="Half price"
                            className={`h-10 pl-8 ${errors.halfPrice ? "border-destructive" : ""}`}
                          />
                        </div>
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                            ₹
                          </span>
                          <Input
                            name="fullPrice"
                            value={formData.fullPrice || ""}
                            onChange={handleInputChange}
                            placeholder="Full price"
                            className={`h-10 pl-8 ${errors.fullPrice ? "border-destructive" : ""}`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Images Upload */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Images (Max 5, up to 5MB each)</Label>
                      <Input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                           if (e.target.files) {
                              const filesArray = Array.from(e.target.files);
                              if (filesArray.length > 5) {
                                toast.error("Maximum 5 images allowed");
                                return;
                              }
                              setMenuImages(filesArray);
                           }
                        }}
                      />
                      <p className="text-xs text-muted-foreground">Selected images will replace existing ones if uploading new.</p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setIsAddModalOpen(false);
                          resetForm();
                        }}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        {isSubmitting ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />{" "}
                            Adding...
                          </>
                        ) : (
                          "Add to Menu"
                        )}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {/* Menu Items List */}
            {!isCafeCreated && (
              <div className="p-4 rounded-lg border border-amber-500/40 bg-amber-500/10 text-sm text-foreground">
                Please save your café details in the <strong>Café Info</strong> tab before adding menu items.
              </div>
            )}
            <div className="space-y-4">
              {menuItems.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No menu items found. Add your first menu item!
                </div>
              ) : (
                menuItems.map((item) => (
                  <Card key={item._id}>
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        {/* Item Info */}
                        <div className="flex items-center gap-4 flex-1">
                          <div className="w-20 h-20 bg-muted rounded-lg flex-shrink-0 overflow-hidden flex items-center justify-center relative border border-border">
                            {item.images && item.images.length > 0 ? (
                              <Dialog>
                                <DialogTrigger asChild>
                                  <div className="w-full h-full relative cursor-pointer group">
                                    <img
                                      src={item.images[0].url}
                                      alt={item.dishName}
                                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                    />
                                    {item.images.length > 1 && (
                                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center transition-colors group-hover:bg-black/60">
                                        <span className="text-white font-bold text-sm">+{item.images.length - 1}</span>
                                      </div>
                                    )}
                                  </div>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
                                  <DialogTitle className="text-2xl font-bold mb-4">{item.dishName} Photos</DialogTitle>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {item.images.map((img, idx) => (
                                      <div key={img.fileId || idx} className="rounded-xl overflow-hidden border border-border shadow-sm">
                                        <img
                                          src={img.url}
                                          alt={`${item.dishName} - ${idx + 1}`}
                                          className="w-full h-auto object-contain bg-muted/30"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </DialogContent>
                              </Dialog>
                            ) : (
                              <div className="w-20 h-20 bg-muted rounded-lg flex-shrink-0 overflow-hidden flex items-center justify-center border border-border">
                                <span className="text-xs text-muted-foreground text-center px-1">No image</span>
                              </div>
                            )}
                          </div>
                          <div>
                            <h3 className="font-semibold">{item.dishName}</h3>
                            {item.isChefSpecial && (
                              <span className="text-[10px] mt-2 mb-2 text-white bg-yellow-500 py-1 px-2 rounded-md">
                                Chef's Special
                              </span>
                            )}
                            <p className="text-sm text-muted-foreground">
                              {item.description || "No description available"}
                            </p>

                            {/* Display Prices */}
                            <p className="font-semibold text-primary">
                              {item.halfPrice && `Half: ₹${item.halfPrice}`}
                              {item.halfPrice && item.fullPrice && " | "}
                              {item.fullPrice && `Full: ₹${item.fullPrice}`}
                            </p>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                          {/* Toggle Availability */}
                          <div className="flex items-center gap-2 border rounded-lg px-3 py-2 bg-card">
                            <Switch
                              checked={item.isAvailable}
                              onCheckedChange={async () => {
                                try {
                                  const { data } = await api.put(`/menu/availability/${item._id}`);
                                  setMenuItems((prev) =>
                                    prev.map((m) =>
                                      m._id === item._id
                                        ? {
                                            ...m,
                                            isAvailable: data.isAvailable,
                                          }
                                        : m,
                                    ),
                                  );
                                  toast.success(
                                    `${item.dishName} marked as ${data.isAvailable ? "Available" : "Unavailable"}`,
                                  );
                                } catch (err: any) {
                                  console.error(
                                    "Failed to toggle availability:",
                                    err,
                                  );
                                  toast.error(
                                    err?.response?.data?.message ||
                                      "Failed to update availability",
                                  );
                                }
                              }}
                            />
                            <span className="text-sm">
                              {item.isAvailable ? "Available" : "Unavailable"}
                            </span>
                          </div>

                          {/* Edit Button */}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(item)}
                          >
                            <Edit className="w-4 h-4 mr-1" /> Edit
                          </Button>

                          {/* Delete Button */}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openDeleteModal(item)}
                          >
                            <Trash2 className="w-4 h-4 mr-1" /> Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            {/* Edit Item Modal */}
            <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
              <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto bg-card border-border shadow-lg transition-colors duration-300">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold text-foreground">
                    Edit Menu Item
                  </DialogTitle>
                  <DialogDescription className="text-muted-foreground">
                    Update the details of your menu item below.
                  </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleEditSubmit} className="space-y-4 mt-4">
                  {/* Dish Name */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">
                      Dish Name *
                    </Label>
                    <Input
                      name="dishName"
                      value={editFormData.dishName || ""}
                      onChange={handleEditInputChange}
                      className={`h-10 bg-background border-border text-foreground ${errors.dishName ? "border-destructive" : ""}`}
                    />
                  </div>

                  {/* Category */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">
                      Category *
                    </Label>
                    <Select
                      value={editFormData.category || ""}
                      onValueChange={handleEditCategoryChange}
                    >
                      <SelectTrigger
                        className={`h-10 bg-background border-border text-foreground ${errors.category ? "border-destructive" : ""}`}
                      >
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        {categories.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">
                      Description
                    </Label>
                    <Textarea
                      name="description"
                      value={editFormData.description || ""}
                      onChange={handleEditInputChange}
                      className="min-h-[80px] resize-none bg-background border-border text-foreground"
                    />
                  </div>

                  {/* Chef Special Toggle */}
                  <div className="flex items-center justify-between space-x-2 p-3 bg-accent/30 rounded-lg border border-border">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground">
                        Chef Special
                      </Label>
                    </div>
                    <Switch
                      checked={editFormData.isChefSpecial}
                      onCheckedChange={handleEditChefSpecialToggle}
                      className="data-[state=checked]:bg-coral"
                    />
                  </div>

                  {/* Half & Full Price */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">
                      Price *
                    </Label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                          ₹
                        </span>
                        <Input
                          name="halfPrice"
                          value={editFormData.halfPrice || ""}
                          onChange={handleEditInputChange}
                          placeholder="Half price"
                          className="h-10 pl-8"
                        />
                      </div>
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                          ₹
                        </span>
                        <Input
                          name="fullPrice"
                          value={editFormData.fullPrice || ""}
                          onChange={handleEditInputChange}
                          placeholder="Full price"
                          className="h-10 pl-8"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Images Upload */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">
                      Replace Images (Max 5, up to 5MB each)
                    </Label>
                    <Input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        if (e.target.files) {
                          const filesArray = Array.from(e.target.files);
                          if (filesArray.length > 5) {
                            toast.error("Maximum 5 images allowed");
                            return;
                          }
                          setEditMenuImages(filesArray);
                        }
                      }}
                    />
                    <p className="text-xs text-muted-foreground">
                      Leave empty to keep existing images.
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsEditModalOpen(false)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      {isSubmitting ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <AlertDialog
              open={isDeleteItemModalOpen}
              onOpenChange={setIsDeleteItemModalOpen}
            >
              <AlertDialogContent className="sm:max-w-md bg-card border-border shadow-xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-xl font-bold text-destructive">
                    Are you sure you want to delete this item?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-base leading-relaxed text-muted-foreground">
                    This action cannot be undone. The dish "
                    {itemToDelete?.dishName}" will be permanently removed from
                    your menu.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-3">
                  <AlertDialogCancel
                    onClick={() => setIsDeleteItemModalOpen(false)}
                    className="flex-1 border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  >
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteItem}
                    disabled={isDeletingItem}
                    className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {isDeletingItem ? "Deleting..." : "Yes, Delete"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </TabsContent>

          {/* QR Code Tab */}
          <TabsContent value="qr-code" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Your QR Code</CardTitle>
                <CardDescription>
                  Download and print your QR code for customers to scan
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center space-y-6">
                <div className="inline-block p-8 bg-sage rounded-2xl">
                  <div className="w-48 h-48 bg-white rounded-lg flex items-center justify-center overflow-hidden">
                    {qrImage ? (
                      <img
                        src={qrImage}
                        alt={`QR Code for ${cafeinfo.cafename}`}
                        className="w-44 h-44 object-contain"
                      />
                    ) : (
                      <div className="w-40 h-40 bg-black rounded-lg flex items-center justify-center">
                        <QrCode className="w-32 h-32 text-white" />
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    {qrImage && (
                      <Button
                        type="button"
                        onClick={() => {
                          const link = document.createElement("a");
                          link.href = qrImage;
                          link.download = `${(cafeinfo.cafename || "cafe").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-qr-code.png`;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }}
                        className="flex-1 bg-coral hover:bg-coral/90 text-coral-foreground"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download QR Code
                      </Button>
                    )}
                    <Button
                      asChild
                      variant="outline"
                      className="flex-1 border-primary text-primary hover:bg-primary/10"
                    >
                      <Link to="/dashboard/qrcode">
                        {qrImage ? "Manage & Print QR Code" : "Generate QR Code"}
                      </Link>
                    </Button>
                  </div>
                </div>
                <div className="bg-cream rounded-lg p-4 text-left">
                  <h4 className="font-semibold mb-2">How to use:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>
                      • Print this QR code and place it on tables, at the
                      entrance, or any visible spot in your café
                    </li>
                    <li>
                      • Customers can scan with their smartphones to access your
                      digital menu
                    </li>
                    <li>• No app downloads required for customers</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <div className="flex justify-center">
              <Card className="w-full max-w-md border-none shadow-lg bg-card/70 backdrop-blur-sm">
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl font-bold text-foreground flex items-center justify-center gap-2">
                    Your Profile
                  </CardTitle>
                  <CardDescription>Your account information</CardDescription>
                </CardHeader>

                <CardContent className="flex flex-col gap-4">
                  {/* Profile Avatar */}
                  <div className="flex justify-center mb-4">
                    <div className="w-20 h-20 bg-gradient-to-br from-primary to-food-600 rounded-full flex items-center justify-center shadow-lg">
                      <span className="text-2xl font-bold text-white uppercase">
                        {(profileData.fullname || "SD")
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => part[0])
                          .join("") || "SD"}
                      </span>
                    </div>
                  </div>

                  {/* Full Name */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">
                      Full Name
                    </Label>
                    <div className="h-11 px-3 py-2 bg-muted/30 border border-border rounded-md flex items-center">
                      <span className="text-foreground capitalize">
                        {profileData.fullname}
                      </span>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">
                      Email
                    </Label>
                    <div className="h-11 px-3 py-2 bg-muted/30 border border-border rounded-md flex items-center">
                      <span className="text-foreground">
                        {profileData.email}
                      </span>
                    </div>
                  </div>

                  {/* Mobile Number */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">
                      Mobile Number
                    </Label>
                    <div className="h-11 px-3 py-2 bg-muted/30 border border-border rounded-md flex items-center">
                      <span className="text-foreground">
                        {profileData.mobile}
                      </span>
                    </div>
                  </div>

                  {/* Account Status */}
                  <div className="flex items-center justify-between p-4 bg-fresh-50 rounded-lg border border-fresh-200 mt-4">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-fresh-500 rounded-full"></div>
                      <span className="text-sm font-medium text-fresh-700">
                        Account Active
                      </span>
                    </div>
                    <span className="text-xs text-fresh-600">Verified ✓</span>
                  </div>

                  {/* Delete Account Section */}
                  <div className="mt-6 pt-6 border-t border-border">
                    <AlertDialog
                      open={isDeleteModalOpen}
                      onOpenChange={setIsDeleteModalOpen}
                    >
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-center text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20 hover:border-destructive/30"
                          onClick={() => setIsDeleteModalOpen(true)}
                        >
                          Delete Account
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="sm:max-w-md">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-xl font-bold text-destructive">
                            Are you sure you want to delete your account?
                          </AlertDialogTitle>
                          <AlertDialogDescription className="text-base leading-relaxed">
                            This action cannot be undone. All your data will be
                            permanently removed, including:
                            <ul className="list-disc list-inside mt-3 space-y-1">
                              <li>Your café information and menu items</li>
                              <li>QR codes and customer data</li>
                              <li>Account settings and preferences</li>
                            </ul>
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="gap-3">
                          <AlertDialogCancel
                            className="flex-1"
                            disabled={isDeletingAccount}
                          >
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleDeleteAccount}
                            disabled={isDeletingAccount}
                            className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {isDeletingAccount ? (
                              <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                Deleting...
                              </>
                            ) : (
                              "Yes, Delete"
                            )}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    <p className="text-xs text-muted-foreground text-center mt-2">
                      This action cannot be undone. All your data will be
                      permanently deleted.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
