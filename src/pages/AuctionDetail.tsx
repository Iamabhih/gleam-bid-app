import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Clock, DollarSign, User, Heart, ArrowLeft } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const AuctionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [auction, setAuction] = useState<any>(null);
  const [bids, setBids] = useState<any[]>([]);
  const [bidAmount, setBidAmount] = useState("");
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isWatchlisted, setIsWatchlisted] = useState(false);

  useEffect(() => {
    // Get user session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    fetchAuctionDetails();
    fetchBids();
    checkWatchlist();

    // Subscribe to realtime bid updates
    const bidsChannel = supabase
      .channel(`bids-${id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "bids",
          filter: `auction_id=eq.${id}`,
        },
        () => {
          fetchBids();
          fetchAuctionDetails();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(bidsChannel);
    };
  }, [id]);

  const fetchAuctionDetails = async () => {
    try {
      const { data, error } = await supabase
        .from("auctions")
        .select("*, profiles(username, full_name)")
        .eq("id", id)
        .single();

      if (error) throw error;
      setAuction(data);
    } catch (error: any) {
      toast.error("Failed to load auction details");
    } finally {
      setLoading(false);
    }
  };

  const fetchBids = async () => {
    try {
      const { data, error } = await supabase
        .from("bids")
        .select("*, profiles(username)")
        .eq("auction_id", id)
        .order("amount", { ascending: false })
        .limit(10);

      if (error) throw error;
      setBids(data || []);
    } catch (error: any) {
      console.error("Failed to load bids:", error);
    }
  };

  const checkWatchlist = async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from("watchlist")
        .select("*")
        .eq("auction_id", id)
        .eq("user_id", user.id)
        .maybeSingle();

      setIsWatchlisted(!!data);
    } catch (error) {
      console.error("Failed to check watchlist:", error);
    }
  };

  const handlePlaceBid = async () => {
    if (!user) {
      toast.error("Please login to place a bid");
      navigate("/auth");
      return;
    }

    const amount = parseFloat(bidAmount);
    const bidIncrement = auction.bid_increment || 1.0;
    const minimumBid = auction.current_price + bidIncrement;

    if (isNaN(amount)) {
      toast.error("Please enter a valid bid amount");
      return;
    }

    if (amount < minimumBid) {
      toast.error(
        `Minimum bid is $${minimumBid.toFixed(2)} (current price + $${bidIncrement.toFixed(2)} increment)`
      );
      return;
    }

    try {
      const { error } = await supabase.from("bids").insert({
        auction_id: id,
        user_id: user.id,
        amount,
      });

      if (error) throw error;

      // Update auction current price
      await supabase
        .from("auctions")
        .update({ current_price: amount })
        .eq("id", id);

      toast.success("Bid placed successfully!");
      setBidAmount("");
    } catch (error: any) {
      toast.error("Failed to place bid");
    }
  };

  const toggleWatchlist = async () => {
    if (!user) {
      toast.error("Please login to add to watchlist");
      navigate("/auth");
      return;
    }

    try {
      if (isWatchlisted) {
        await supabase
          .from("watchlist")
          .delete()
          .eq("auction_id", id)
          .eq("user_id", user.id);
        toast.success("Removed from watchlist");
      } else {
        await supabase.from("watchlist").insert({
          auction_id: id,
          user_id: user.id,
        });
        toast.success("Added to watchlist");
      }
      setIsWatchlisted(!isWatchlisted);
    } catch (error: any) {
      toast.error("Failed to update watchlist");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-12 text-center">
          <p className="text-muted-foreground">Loading auction...</p>
        </div>
      </div>
    );
  }

  if (!auction) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-12 text-center">
          <p className="text-muted-foreground">Auction not found</p>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "live":
        return "bg-success text-success-foreground";
      case "scheduled":
        return "bg-secondary text-secondary-foreground";
      case "ended":
        return "bg-muted text-muted-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" onClick={() => navigate("/auctions")} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Auctions
        </Button>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Image Section */}
          <div className="space-y-4">
            <div className="relative rounded-lg overflow-hidden shadow-xl">
              <img
                src={auction.image_url || "https://images.unsplash.com/photo-1581092583537-20d51876f99d?w=800"}
                alt={auction.title}
                className="w-full h-96 object-cover"
              />
              <Badge className={`absolute top-4 right-4 ${getStatusColor(auction.status)}`}>
                {auction.status.toUpperCase()}
              </Badge>
            </div>
          </div>

          {/* Details Section */}
          <div className="space-y-6">
            <div>
              <h1 className="text-4xl font-bold mb-2">{auction.title}</h1>
              <p className="text-muted-foreground">{auction.description}</p>
            </div>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-3xl text-secondary">
                  Current Bid: ${auction.current_price.toFixed(2)}
                </CardTitle>
                <CardDescription>
                  {auction.status === "live" && (
                    <span className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Ends {formatDistanceToNow(new Date(auction.end_time), { addSuffix: true })}
                    </span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {auction.status === "live" && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        placeholder="Enter your bid"
                        value={bidAmount}
                        onChange={(e) => setBidAmount(e.target.value)}
                        min={auction.current_price + (auction.bid_increment || 1)}
                        step={auction.bid_increment || 1}
                      />
                      <Button variant="secondary" onClick={handlePlaceBid}>
                        Place Bid
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Minimum bid: ${(auction.current_price + (auction.bid_increment || 1)).toFixed(2)}
                      {auction.bid_increment && ` (increment: $${auction.bid_increment.toFixed(2)})`}
                    </p>
                  </div>
                )}

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={toggleWatchlist}
                >
                  <Heart className={`mr-2 h-4 w-4 ${isWatchlisted ? "fill-current text-destructive" : ""}`} />
                  {isWatchlisted ? "Remove from Watchlist" : "Add to Watchlist"}
                </Button>
              </CardContent>
            </Card>

            {/* Bid History */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Recent Bids</CardTitle>
              </CardHeader>
              <CardContent>
                {bids.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">No bids yet</p>
                ) : (
                  <div className="space-y-2">
                    {bids.map((bid) => (
                      <div key={bid.id} className="flex justify-between items-center p-3 bg-muted rounded-lg">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{bid.profiles?.username || "Anonymous"}</span>
                        </div>
                        <div className="flex items-center gap-2 font-bold text-secondary">
                          <DollarSign className="h-4 w-4" />
                          <span>${bid.amount.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuctionDetail;
