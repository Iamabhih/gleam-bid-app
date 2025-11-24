import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tables, TablesInsert } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";

export type Category = Tables<"categories">;

export const useCategories = () => {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name");

      if (error) throw error;
      return data as Category[];
    },
  });
};

export const useAuctionCategories = (auctionId: string) => {
  return useQuery({
    queryKey: ["auction-categories", auctionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("auction_categories")
        .select(`
          id,
          category_id,
          categories (
            id,
            name,
            slug,
            icon
          )
        `)
        .eq("auction_id", auctionId);

      if (error) throw error;
      return data;
    },
    enabled: !!auctionId,
  });
};

export const useAddAuctionCategory = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      auctionId,
      categoryId,
    }: {
      auctionId: string;
      categoryId: string;
    }) => {
      const { data, error } = await supabase
        .from("auction_categories")
        .insert({ auction_id: auctionId, category_id: categoryId })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["auction-categories", variables.auctionId],
      });
      toast({
        title: "Success",
        description: "Category added to auction",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useRemoveAuctionCategory = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      auctionId,
      categoryId,
    }: {
      auctionId: string;
      categoryId: string;
    }) => {
      const { error } = await supabase
        .from("auction_categories")
        .delete()
        .eq("auction_id", auctionId)
        .eq("category_id", categoryId);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["auction-categories", variables.auctionId],
      });
      toast({
        title: "Success",
        description: "Category removed from auction",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};
