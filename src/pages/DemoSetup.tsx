import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

const DemoSetup = () => {
  const [loading, setLoading] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<any[]>([]);
  const { toast } = useToast();
  const navigate = useNavigate();

  const setupDemo = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast({
          title: "Error",
          description: "You must be logged in as admin to setup demo data",
          variant: "destructive",
        });
        return;
      }

      const { data, error } = await supabase.functions.invoke('setup-demo', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;

      setDemoAccounts(data.demoAccounts);
      toast({
        title: "Success!",
        description: "Demo data has been created successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 py-12 px-4">
      <div className="container mx-auto max-w-2xl">
        <Card className="p-8">
          <h1 className="text-3xl font-bold mb-4">Demo Setup</h1>
          <p className="text-muted-foreground mb-6">
            Click the button below to populate your auction platform with demo data including:
          </p>
          <ul className="list-disc list-inside mb-6 text-muted-foreground space-y-2">
            <li>3 demo bidder accounts</li>
            <li>10 sample auctions (live, scheduled, and ended)</li>
            <li>Realistic bid history</li>
            <li>Watchlist entries</li>
          </ul>

          <Button 
            onClick={setupDemo} 
            disabled={loading}
            className="w-full mb-6"
            size="lg"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Setup Demo Data
          </Button>

          {demoAccounts.length > 0 && (
            <div className="mt-6 p-4 bg-secondary rounded-lg">
              <h2 className="font-semibold mb-3">Demo Accounts Created:</h2>
              {demoAccounts.map((account, idx) => (
                <div key={idx} className="mb-2 text-sm">
                  <span className="font-mono">{account.email}</span>
                  <span className="mx-2">•</span>
                  <span className="font-mono">{account.password}</span>
                </div>
              ))}
              <Button 
                onClick={() => navigate('/auctions')} 
                className="mt-4 w-full"
                variant="secondary"
              >
                View Auctions
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default DemoSetup;
