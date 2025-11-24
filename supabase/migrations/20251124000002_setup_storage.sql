-- Create storage bucket for auction images
INSERT INTO storage.buckets (id, name, public)
VALUES ('auction-images', 'auction-images', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage bucket for profile avatars
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for auction images
CREATE POLICY "Anyone can view auction images"
ON storage.objects FOR SELECT
USING (bucket_id = 'auction-images');

CREATE POLICY "Admins can upload auction images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'auction-images' AND
  (SELECT has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Admins can update auction images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'auction-images' AND (SELECT has_role(auth.uid(), 'admin')));

CREATE POLICY "Admins can delete auction images"
ON storage.objects FOR DELETE
USING (bucket_id = 'auction-images' AND (SELECT has_role(auth.uid(), 'admin')));

-- Set up storage policies for avatars
CREATE POLICY "Anyone can view avatars"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'avatars' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own avatar"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'avatars' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own avatar"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'avatars' AND
  auth.uid()::text = (storage.foldername(name))[1]
);
