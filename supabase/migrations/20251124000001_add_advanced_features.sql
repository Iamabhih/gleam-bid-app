-- Create categories table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  slug TEXT UNIQUE NOT NULL,
  icon TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create auction_categories junction table (many-to-many)
CREATE TABLE auction_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID REFERENCES auctions(id) ON DELETE CASCADE NOT NULL,
  category_id UUID REFERENCES categories(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(auction_id, category_id)
);

-- Create notification types enum
CREATE TYPE notification_type AS ENUM (
  'bid_placed',
  'outbid',
  'auction_won',
  'auction_lost',
  'auction_ending_soon',
  'auction_started',
  'auction_cancelled'
);

-- Create notifications table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  auction_id UUID REFERENCES auctions(id) ON DELETE CASCADE,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create payment status enum
CREATE TYPE payment_status AS ENUM ('pending', 'processing', 'completed', 'failed', 'refunded');

-- Create payments table
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID REFERENCES auctions(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status payment_status DEFAULT 'pending',
  payment_method TEXT,
  transaction_id TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add bid_increment field to auctions
ALTER TABLE auctions ADD COLUMN bid_increment DECIMAL(10, 2) DEFAULT 1.00;

-- Add winner_id field to auctions
ALTER TABLE auctions ADD COLUMN winner_id UUID REFERENCES profiles(id) ON DELETE SET NULL;

-- Add views_count to auctions for analytics
ALTER TABLE auctions ADD COLUMN views_count INTEGER DEFAULT 0;

-- Create auction_views table for tracking
CREATE TABLE auction_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID REFERENCES auctions(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security for new tables
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE auction_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE auction_views ENABLE ROW LEVEL SECURITY;

-- Categories policies
CREATE POLICY "Categories are viewable by everyone"
  ON categories FOR SELECT
  USING (true);

CREATE POLICY "Only admins can manage categories"
  ON categories FOR ALL
  USING (has_role(auth.uid(), 'admin'));

-- Auction categories policies
CREATE POLICY "Auction categories are viewable by everyone"
  ON auction_categories FOR SELECT
  USING (true);

CREATE POLICY "Only admins can manage auction categories"
  ON auction_categories FOR ALL
  USING (has_role(auth.uid(), 'admin'));

-- Notifications policies
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);

-- Payments policies
CREATE POLICY "Users can view their own payments"
  ON payments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all payments"
  ON payments FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "System can create payments"
  ON payments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Auction views policies
CREATE POLICY "Anyone can record auction views"
  ON auction_views FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can view all auction views"
  ON auction_views FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

-- Create triggers for updated_at
CREATE TRIGGER update_categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create function to determine auction winner
CREATE OR REPLACE FUNCTION determine_auction_winner()
RETURNS TRIGGER
LANGUAGE PLPGSQL
AS $$
BEGIN
  -- Only for auctions that just ended
  IF NEW.status = 'ended' AND OLD.status = 'live' THEN
    -- Find the highest bid and set the winner
    UPDATE auctions
    SET winner_id = (
      SELECT user_id
      FROM bids
      WHERE auction_id = NEW.id
      ORDER BY amount DESC, created_at ASC
      LIMIT 1
    )
    WHERE id = NEW.id;

    -- Create notification for winner
    IF (SELECT winner_id FROM auctions WHERE id = NEW.id) IS NOT NULL THEN
      INSERT INTO notifications (user_id, type, title, message, auction_id)
      SELECT
        winner_id,
        'auction_won',
        'Congratulations! You won an auction',
        'You won the auction: ' || NEW.title,
        NEW.id
      FROM auctions
      WHERE id = NEW.id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for determining auction winner
CREATE TRIGGER on_auction_ended
  AFTER UPDATE ON auctions
  FOR EACH ROW
  EXECUTE FUNCTION determine_auction_winner();

-- Create function to notify on outbid
CREATE OR REPLACE FUNCTION notify_outbid()
RETURNS TRIGGER
LANGUAGE PLPGSQL
AS $$
DECLARE
  previous_bidder_id UUID;
  auction_title TEXT;
BEGIN
  -- Get the previous highest bidder (if any)
  SELECT user_id INTO previous_bidder_id
  FROM bids
  WHERE auction_id = NEW.auction_id
    AND user_id != NEW.user_id
    AND amount = (
      SELECT MAX(amount)
      FROM bids
      WHERE auction_id = NEW.auction_id
        AND created_at < NEW.created_at
    )
  LIMIT 1;

  -- Get auction title
  SELECT title INTO auction_title
  FROM auctions
  WHERE id = NEW.auction_id;

  -- Create notification for previous bidder
  IF previous_bidder_id IS NOT NULL THEN
    INSERT INTO notifications (user_id, type, title, message, auction_id)
    VALUES (
      previous_bidder_id,
      'outbid',
      'You have been outbid!',
      'Someone placed a higher bid on: ' || auction_title,
      NEW.auction_id
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for outbid notifications
CREATE TRIGGER on_bid_placed
  AFTER INSERT ON bids
  FOR EACH ROW
  EXECUTE FUNCTION notify_outbid();

-- Create function to track auction views
CREATE OR REPLACE FUNCTION increment_auction_views()
RETURNS TRIGGER
LANGUAGE PLPGSQL
AS $$
BEGIN
  UPDATE auctions
  SET views_count = views_count + 1
  WHERE id = NEW.auction_id;

  RETURN NEW;
END;
$$;

-- Create trigger for incrementing views
CREATE TRIGGER on_auction_view
  AFTER INSERT ON auction_views
  FOR EACH ROW
  EXECUTE FUNCTION increment_auction_views();

-- Insert default categories
INSERT INTO categories (name, description, slug, icon) VALUES
  ('Electronics', 'Electronic devices and gadgets', 'electronics', 'Laptop'),
  ('Art & Collectibles', 'Fine art, collectibles, and antiques', 'art-collectibles', 'Palette'),
  ('Jewelry & Watches', 'Luxury jewelry and timepieces', 'jewelry-watches', 'Watch'),
  ('Automobiles', 'Cars, motorcycles, and vehicles', 'automobiles', 'Car'),
  ('Real Estate', 'Properties and land', 'real-estate', 'Home'),
  ('Fashion & Accessories', 'Clothing, shoes, and fashion accessories', 'fashion-accessories', 'Shirt'),
  ('Sports & Memorabilia', 'Sports equipment and collectibles', 'sports-memorabilia', 'Trophy'),
  ('Home & Garden', 'Furniture, decor, and garden items', 'home-garden', 'Sofa'),
  ('Books & Media', 'Books, music, movies, and games', 'books-media', 'Book'),
  ('Other', 'Miscellaneous items', 'other', 'Package');

-- Enable realtime for new tables
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE payments;

-- Create indexes for better performance
CREATE INDEX idx_auction_categories_auction_id ON auction_categories(auction_id);
CREATE INDEX idx_auction_categories_category_id ON auction_categories(category_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(read);
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_auction_id ON payments(auction_id);
CREATE INDEX idx_auction_views_auction_id ON auction_views(auction_id);
CREATE INDEX idx_bids_auction_id ON bids(auction_id);
CREATE INDEX idx_bids_user_id ON bids(user_id);
CREATE INDEX idx_auctions_status ON auctions(status);
CREATE INDEX idx_auctions_end_time ON auctions(end_time);
