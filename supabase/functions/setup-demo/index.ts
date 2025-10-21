import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.75.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Create demo users
    const demoUsers = [
      { email: 'sarah@demo.com', password: 'DemoUser2024!', username: 'sarah_j', full_name: 'Sarah Johnson' },
      { email: 'michael@demo.com', password: 'DemoUser2024!', username: 'michael_c', full_name: 'Michael Chen' },
      { email: 'emma@demo.com', password: 'DemoUser2024!', username: 'emma_r', full_name: 'Emma Rodriguez' },
    ]

    const userIds: string[] = []

    for (const user of demoUsers) {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: {
          username: user.username,
          full_name: user.full_name,
        }
      })

      if (error) {
        console.error(`Error creating ${user.email}:`, error)
      } else if (data.user) {
        userIds.push(data.user.id)
        console.log(`Created user: ${user.email}`)
      }
    }

    if (userIds.length < 3) {
      throw new Error('Failed to create all demo users')
    }

    // Get the admin user (whoever is calling this function)
    const authHeader = req.headers.get('Authorization')!
    const token = authHeader.replace('Bearer ', '')
    const { data: { user: adminUser } } = await supabaseAdmin.auth.getUser(token)
    
    if (!adminUser) {
      throw new Error('No admin user found')
    }

    // Create auctions
    const auctionData = [
      {
        title: 'Vintage Rolex Submariner Watch',
        description: 'Authentic 1970s Rolex Submariner in excellent condition. This iconic timepiece features the original bracelet, crown, and movement. Recently serviced and keeping perfect time. Includes original box and papers. A true collector\'s piece with timeless design and investment potential.',
        starting_price: 6000,
        current_price: 8500,
        reserve_price: 9000,
        status: 'live',
        start_time: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        image_url: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800',
        bids: [
          { user_idx: 0, amount: 6000, hours_ago: 5 },
          { user_idx: 1, amount: 6500, hours_ago: 4.5 },
          { user_idx: 0, amount: 7000, hours_ago: 3 },
          { user_idx: 2, amount: 7500, hours_ago: 2 },
          { user_idx: 0, amount: 8000, hours_ago: 0.75 },
          { user_idx: 1, amount: 8500, hours_ago: 0.5 },
        ]
      },
      {
        title: '1965 Ford Mustang GT Convertible',
        description: 'Fully restored classic Mustang GT convertible in pristine condition. Original 289 V8 engine, 4-speed manual transmission. Complete frame-off restoration completed in 2023. New interior, chrome, and paint. Matching numbers. This beautiful pony car turns heads everywhere and drives like a dream.',
        starting_price: 35000,
        current_price: 45000,
        reserve_price: 48000,
        status: 'live',
        start_time: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
        image_url: 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800',
        bids: [
          { user_idx: 1, amount: 35000, hours_ago: 7 },
          { user_idx: 2, amount: 38000, hours_ago: 5 },
          { user_idx: 0, amount: 40000, hours_ago: 3 },
          { user_idx: 1, amount: 42000, hours_ago: 2 },
          { user_idx: 2, amount: 45000, hours_ago: 1 },
        ]
      },
      {
        title: 'Rare First Edition Harry Potter Book',
        description: 'Harry Potter and the Philosopher\'s Stone, first edition, first printing with all the classic errors (wand error on page 53). Hardcover in near-mint condition with original dust jacket. Authenticated by book experts. An incredible piece of literary history and a smart investment for collectors.',
        starting_price: 1500,
        current_price: 2300,
        reserve_price: 2800,
        status: 'live',
        start_time: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
        image_url: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800',
        bids: [
          { user_idx: 2, amount: 1500, hours_ago: 10 },
          { user_idx: 0, amount: 1800, hours_ago: 8 },
          { user_idx: 1, amount: 2000, hours_ago: 6 },
          { user_idx: 2, amount: 2300, hours_ago: 4 },
        ]
      },
      {
        title: 'Abstract Oil Painting by Local Artist',
        description: 'Large-format original oil painting (48"x36") by acclaimed contemporary artist. Bold colors and dynamic composition. Perfect statement piece for modern homes or offices. Comes with certificate of authenticity. Previously exhibited in gallery shows. Ready to hang with gallery wire.',
        starting_price: 800,
        current_price: 1200,
        reserve_price: 1400,
        status: 'live',
        start_time: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        image_url: 'https://images.unsplash.com/photo-1561214115-f2f134cc4912?w=800',
        bids: [
          { user_idx: 0, amount: 800, hours_ago: 3 },
          { user_idx: 1, amount: 950, hours_ago: 2 },
          { user_idx: 2, amount: 1100, hours_ago: 1 },
          { user_idx: 0, amount: 1200, hours_ago: 0.5 },
        ]
      },
      {
        title: 'Antique Victorian Diamond Ring',
        description: 'Stunning Victorian-era diamond engagement ring circa 1890. Features a 1.2 carat old European cut diamond in 18k yellow gold setting. Exquisite hand-engraved details. Professionally cleaned and inspected. Comes with GIA certification and appraisal. A timeless heirloom piece.',
        starting_price: 3500,
        current_price: 3500,
        reserve_price: 4200,
        status: 'scheduled',
        start_time: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        image_url: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800',
        bids: []
      },
      {
        title: 'Limited Edition Sneaker Collection',
        description: 'Rare collection of 5 pairs of limited edition Nike and Adidas sneakers. All size 10, deadstock condition in original boxes. Includes Nike Air Jordan 1 Retro High OG, Yeezy Boost 350 V2, and more. Perfect for collectors or resellers. Combined retail value over $2000.',
        starting_price: 1200,
        current_price: 1200,
        reserve_price: 1600,
        status: 'scheduled',
        start_time: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
        image_url: 'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=800',
        bids: []
      },
      {
        title: 'Signed Baseball Card Collection',
        description: 'Premium collection of 25 authenticated signed baseball cards from HOF legends. Includes Mickey Mantle, Babe Ruth, Willie Mays, and more. All cards professionally graded and encapsulated. Certificates of authenticity included. A museum-quality collection for serious collectors.',
        starting_price: 5000,
        current_price: 5000,
        reserve_price: 6500,
        status: 'scheduled',
        start_time: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
        image_url: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?w=800',
        bids: []
      },
      {
        title: 'Designer Leather Handbag',
        description: 'Authentic Louis Vuitton Neverfull MM handbag in excellent pre-owned condition. Classic monogram canvas with red interior. Minimal signs of wear. Includes dust bag and authenticity card. A timeless luxury accessory.',
        starting_price: 600,
        current_price: 850,
        reserve_price: 800,
        status: 'ended',
        start_time: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        image_url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800',
        bids: [
          { user_idx: 0, amount: 850, hours_ago: 26 },
        ]
      },
      {
        title: 'Gaming PC Build (RTX 4090)',
        description: 'High-end custom gaming PC. Specs: RTX 4090, AMD Ryzen 9 7950X, 64GB DDR5 RAM, 2TB NVMe SSD, custom water cooling, RGB lighting. Runs all games at max settings 4K. Built 6 months ago, like new. Includes keyboard and mouse.',
        starting_price: 2500,
        current_price: 3200,
        reserve_price: 3000,
        status: 'ended',
        start_time: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        image_url: 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=800',
        bids: [
          { user_idx: 1, amount: 3200, hours_ago: 51 },
        ]
      },
      {
        title: 'Professional Camera Equipment Bundle',
        description: 'Complete photography kit: Canon EOS R5 body, RF 24-70mm f/2.8L lens, RF 70-200mm f/2.8L lens, 3 batteries, charger, memory cards, camera bag. Low shutter count (under 5k). Perfect condition. Everything needed to start professional photography.',
        starting_price: 3500,
        current_price: 4500,
        reserve_price: 4200,
        status: 'ended',
        start_time: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        image_url: 'https://images.unsplash.com/photo-1606980707986-9f2a9a7d2c24?w=800',
        bids: [
          { user_idx: 2, amount: 4500, hours_ago: 77 },
        ]
      }
    ]

    for (const auction of auctionData) {
      const { data: insertedAuction, error: auctionError } = await supabaseAdmin
        .from('auctions')
        .insert({
          title: auction.title,
          description: auction.description,
          starting_price: auction.starting_price,
          current_price: auction.current_price,
          reserve_price: auction.reserve_price,
          status: auction.status,
          start_time: auction.start_time,
          end_time: auction.end_time,
          created_by: adminUser.id,
          image_url: auction.image_url
        })
        .select()
        .single()

      if (auctionError) {
        console.error('Error creating auction:', auctionError)
        continue
      }

      // Create bids for this auction
      for (const bid of auction.bids) {
        const bidTime = new Date(Date.now() - bid.hours_ago * 60 * 60 * 1000).toISOString()
        const { error: bidError } = await supabaseAdmin
          .from('bids')
          .insert({
            auction_id: insertedAuction.id,
            user_id: userIds[bid.user_idx],
            amount: bid.amount,
            created_at: bidTime
          })

        if (bidError) {
          console.error('Error creating bid:', bidError)
        }
      }

      // Add some watchlist entries
      if (auction.status === 'live' || auction.status === 'scheduled') {
        const randomUsers = userIds.slice(0, Math.floor(Math.random() * 2) + 1)
        for (const userId of randomUsers) {
          await supabaseAdmin
            .from('watchlist')
            .insert({
              user_id: userId,
              auction_id: insertedAuction.id
            })
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Demo data created successfully',
        demoAccounts: demoUsers.map(u => ({ email: u.email, password: 'DemoUser2024!' }))
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred'
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})
