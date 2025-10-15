import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, DollarSign, Eye } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";

interface AuctionCardProps {
  auction: {
    id: string;
    title: string;
    description: string;
    current_price: number;
    image_url: string;
    status: string;
    start_time: string;
    end_time: string;
  };
}

export const AuctionCard = ({ auction }: AuctionCardProps) => {
  const navigate = useNavigate();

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

  const getTimeDisplay = () => {
    const now = new Date();
    const startTime = new Date(auction.start_time);
    const endTime = new Date(auction.end_time);

    if (auction.status === "live") {
      return `Ends ${formatDistanceToNow(endTime, { addSuffix: true })}`;
    } else if (auction.status === "scheduled") {
      return `Starts ${formatDistanceToNow(startTime, { addSuffix: true })}`;
    } else {
      return "Auction ended";
    }
  };

  return (
    <Card className="overflow-hidden hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer group">
      <div className="relative overflow-hidden h-48">
        <img
          src={auction.image_url || "https://images.unsplash.com/photo-1581092583537-20d51876f99d?w=800"}
          alt={auction.title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
        />
        <Badge className={`absolute top-4 right-4 ${getStatusColor(auction.status)}`}>
          {auction.status.toUpperCase()}
        </Badge>
      </div>

      <CardHeader>
        <CardTitle className="text-xl line-clamp-1">{auction.title}</CardTitle>
        <p className="text-sm text-muted-foreground line-clamp-2">{auction.description}</p>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-center gap-2 text-lg font-bold text-secondary">
          <DollarSign className="h-5 w-5" />
          <span>${auction.current_price.toFixed(2)}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span>{getTimeDisplay()}</span>
        </div>
      </CardContent>

      <CardFooter>
        <Button
          className="w-full"
          variant={auction.status === "live" ? "secondary" : "default"}
          onClick={() => navigate(`/auction/${auction.id}`)}
        >
          <Eye className="mr-2 h-4 w-4" />
          {auction.status === "live" ? "Bid Now" : "View Details"}
        </Button>
      </CardFooter>
    </Card>
  );
};
