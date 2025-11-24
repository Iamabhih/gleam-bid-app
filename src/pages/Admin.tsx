import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Plus, Edit, Trash2 } from "lucide-react";
import { AuctionCard } from "@/components/AuctionCard";
import { CategorySelect } from "@/components/CategorySelect";
import { ImageUpload } from "@/components/ImageUpload";

const Admin = () => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [auctions, setAuctions] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    starting_price: "",
    reserve_price: "",
    bid_increment: "1.00",
    image_url: "",
    status: "draft",
    start_time: "",
    end_time: "",
  });

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        navigate("/auth");
        return;
      }

      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (!roleData) {
        toast.error("Access denied: Admin privileges required");
        navigate("/");
        return;
      }

      setIsAdmin(true);
      fetchAuctions();
    } catch (error) {
      toast.error("Failed to verify admin access");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const fetchAuctions = async () => {
    try {
      const { data, error } = await supabase
        .from("auctions")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAuctions(data || []);
    } catch (error: any) {
      toast.error("Failed to load auctions");
    }
  };

  const handleCreateAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) throw new Error("Not authenticated");

      const { data: auction, error } = await supabase.from("auctions").insert([{
        title: formData.title,
        description: formData.description,
        starting_price: parseFloat(formData.starting_price),
        current_price: parseFloat(formData.starting_price),
        reserve_price: formData.reserve_price ? parseFloat(formData.reserve_price) : null,
        bid_increment: parseFloat(formData.bid_increment),
        image_url: formData.image_url,
        status: formData.status as any,
        start_time: formData.start_time,
        end_time: formData.end_time,
        created_by: session.user.id,
      }]).select().single();

      if (error) throw error;

      // Add categories
      if (selectedCategories.length > 0 && auction) {
        const categoryInserts = selectedCategories.map(catId => ({
          auction_id: auction.id,
          category_id: catId,
        }));
        await supabase.from("auction_categories").insert(categoryInserts);
      }

      toast.success("Auction created successfully!");
      resetForm();
      fetchAuctions();
    } catch (error: any) {
      toast.error("Failed to create auction: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditAuction = async (auction: any) => {
    setEditingId(auction.id);
    setFormData({
      title: auction.title,
      description: auction.description || "",
      starting_price: auction.starting_price.toString(),
      reserve_price: auction.reserve_price?.toString() || "",
      bid_increment: auction.bid_increment?.toString() || "1.00",
      image_url: auction.image_url || "",
      status: auction.status,
      start_time: new Date(auction.start_time).toISOString().slice(0, 16),
      end_time: new Date(auction.end_time).toISOString().slice(0, 16),
    });

    // Fetch categories for this auction
    const { data: auctionCats } = await supabase
      .from("auction_categories")
      .select("category_id")
      .eq("auction_id", auction.id);

    setSelectedCategories(auctionCats?.map(ac => ac.category_id) || []);
    setShowForm(true);
  };

  const handleUpdateAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;

    setLoading(true);

    try {
      const { error } = await supabase
        .from("auctions")
        .update({
          title: formData.title,
          description: formData.description,
          starting_price: parseFloat(formData.starting_price),
          reserve_price: formData.reserve_price ? parseFloat(formData.reserve_price) : null,
          bid_increment: parseFloat(formData.bid_increment),
          image_url: formData.image_url,
          status: formData.status as any,
          start_time: formData.start_time,
          end_time: formData.end_time,
        })
        .eq("id", editingId);

      if (error) throw error;

      // Update categories - delete old and insert new
      await supabase.from("auction_categories").delete().eq("auction_id", editingId);

      if (selectedCategories.length > 0) {
        const categoryInserts = selectedCategories.map(catId => ({
          auction_id: editingId,
          category_id: catId,
        }));
        await supabase.from("auction_categories").insert(categoryInserts);
      }

      toast.success("Auction updated successfully!");
      resetForm();
      fetchAuctions();
    } catch (error: any) {
      toast.error("Failed to update auction: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setSelectedCategories([]);
    setFormData({
      title: "",
      description: "",
      starting_price: "",
      reserve_price: "",
      bid_increment: "1.00",
      image_url: "",
      status: "draft",
      start_time: "",
      end_time: "",
    });
  };

  const handleDeleteAuction = async (id: string) => {
    if (!confirm("Are you sure you want to delete this auction?")) return;

    try {
      const { error } = await supabase.from("auctions").delete().eq("id", id);

      if (error) throw error;

      toast.success("Auction deleted successfully!");
      fetchAuctions();
    } catch (error: any) {
      toast.error("Failed to delete auction");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-12 text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-12">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">
            Admin <span className="bg-gradient-gold bg-clip-text text-transparent">Panel</span>
          </h1>
          <Button variant="secondary" onClick={() => { resetForm(); setShowForm(!showForm); }}>
            <Plus className="mr-2 h-4 w-4" />
            Create Auction
          </Button>
        </div>

        {showForm && (
          <Card className="mb-8 shadow-xl">
            <CardHeader>
              <CardTitle>{editingId ? "Edit Auction" : "Create New Auction"}</CardTitle>
              <CardDescription>
                {editingId ? "Update the auction details" : "Fill in the details to create a new auction"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={editingId ? handleUpdateAuction : handleCreateAuction} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <Label>Auction Image</Label>
                    <ImageUpload
                      bucket="auction-images"
                      currentImageUrl={formData.image_url}
                      onImageUploaded={(url) => setFormData({ ...formData, image_url: url })}
                      maxSizeMB={5}
                    />
                    <div className="pt-2">
                      <Label htmlFor="image_url">Or enter image URL</Label>
                      <Input
                        id="image_url"
                        type="url"
                        value={formData.image_url}
                        onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                        placeholder="https://example.com/image.jpg"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="starting_price">Starting Price *</Label>
                    <Input
                      id="starting_price"
                      type="number"
                      step="0.01"
                      value={formData.starting_price}
                      onChange={(e) => setFormData({ ...formData, starting_price: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reserve_price">Reserve Price</Label>
                    <Input
                      id="reserve_price"
                      type="number"
                      step="0.01"
                      value={formData.reserve_price}
                      onChange={(e) => setFormData({ ...formData, reserve_price: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bid_increment">Bid Increment *</Label>
                    <Input
                      id="bid_increment"
                      type="number"
                      step="0.01"
                      value={formData.bid_increment}
                      onChange={(e) => setFormData({ ...formData, bid_increment: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="start_time">Start Time *</Label>
                    <Input
                      id="start_time"
                      type="datetime-local"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="end_time">End Time *</Label>
                    <Input
                      id="end_time"
                      type="datetime-local"
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status">Status *</Label>
                    <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="scheduled">Scheduled</SelectItem>
                        <SelectItem value="live">Live</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Categories (max 3)</Label>
                  <CategorySelect
                    selectedCategories={selectedCategories}
                    onCategoriesChange={setSelectedCategories}
                    maxCategories={3}
                  />
                </div>

                <div className="flex gap-2">
                  <Button type="submit" variant="secondary" disabled={loading}>
                    {editingId ? "Update Auction" : "Create Auction"}
                  </Button>
                  <Button type="button" variant="ghost" onClick={resetForm}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          <h2 className="text-2xl font-bold">All Auctions</h2>
          {auctions.length === 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>No Auctions</CardTitle>
                <CardDescription>Create your first auction to get started!</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {auctions.map((auction) => (
                <div key={auction.id} className="relative group">
                  <AuctionCard auction={auction} />
                  <div className="absolute top-2 left-2 right-2 z-10 flex justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="secondary"
                      size="icon"
                      onClick={() => handleEditAuction(auction)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => handleDeleteAuction(auction.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Admin;
