-- Demo published listings for Resources Ltd (public browse /listings)
DO $$
DECLARE
  v_tenant UUID := '81241d65-f269-4500-a852-b0e721fca70e';
BEGIN
  INSERT INTO properties (
    id, tenant_id, slug, name, description, type, address_line1, city, state, country,
    listing_price, rental_price, bedrooms, bathrooms, status, created_at, updated_at
  ) VALUES
    ('b1000001-0000-4000-8000-000000000001', v_tenant, '2br-lekki-phase-1', '2 Bedroom Apartment — Lekki Phase 1', 'Serviced flat near Admiralty Way.', 'apartment', '12 Admiralty Way', 'Lagos', 'Lagos', 'NG', NULL, 2800000, 2, 2, 'active', NOW(), NOW()),
    ('b1000001-0000-4000-8000-000000000002', v_tenant, 'penthouse-victoria-island', 'Penthouse — Victoria Island', 'Skyline views with private elevator.', 'condo', '8A Ozumba Mbadiwe Ave', 'Lagos', 'Lagos', 'NG', 420000000, NULL, 4, 4.5, 'active', NOW(), NOW()),
    ('b1000001-0000-4000-8000-000000000003', v_tenant, 'retail-plaza-ikeja', 'Retail Plaza Unit — Ikeja GRA', 'Ground-floor showroom with parking.', 'commercial', '44 Isaac John St', 'Lagos', 'Lagos', 'NG', NULL, 1500000, NULL, 2, 'active', NOW(), NOW()),
    ('b1000001-0000-4000-8000-000000000004', v_tenant, '4br-banana-island', '4 Bedroom Duplex — Banana Island', 'Waterfront family home with staff quarters.', 'house', '5 Banana Island Rd', 'Lagos', 'Lagos', 'NG', 950000000, NULL, 4, 5, 'active', NOW(), NOW()),
    ('b1000001-0000-4000-8000-000000000005', v_tenant, 'studio-yaba', 'Studio — Yaba', 'Compact studio for young professionals.', 'apartment', '18 Herbert Macaulay Way', 'Lagos', 'Lagos', 'NG', NULL, 850000, 1, 1, 'active', NOW(), NOW()),
    ('b1000001-0000-4000-8000-000000000006', v_tenant, 'terrace-gwarinpa', '3 Bedroom Terrace — Gwarinpa', 'Gated estate with power backup.', 'house', 'Plot 22 3rd Ave', 'Abuja', 'FCT', 'NG', NULL, 3200000, 3, 3, 'active', NOW(), NOW()),
    ('b1000001-0000-4000-8000-000000000007', v_tenant, 'warehouse-apapa', 'Warehouse — Apapa', '12,000 sqft logistics space.', 'warehouse', '22 Creek Rd', 'Lagos', 'Lagos', 'NG', NULL, 4500000, NULL, 1, 'active', NOW(), NOW()),
    ('b1000001-0000-4000-8000-000000000008', v_tenant, 'duplex-asokoro', '5 Bedroom Duplex — Asokoro', 'Diplomatic zone residence.', 'house', '9 Justice Sowemimo St', 'Abuja', 'FCT', 'NG', 380000000, NULL, 5, 6, 'active', NOW(), NOW()),
    ('b1000001-0000-4000-8000-000000000009', v_tenant, '3br-magodo', '3 Bedroom Flat — Magodo', 'Family flat close to schools.', 'apartment', '6 CMD Rd', 'Lagos', 'Lagos', 'NG', NULL, 1900000, 3, 3, 'active', NOW(), NOW())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO property_listings (
    id, tenant_id, property_id, listing_code, slug, title, headline, description,
    listing_type, status, price, rental_price, currency, is_featured, published_at, expires_at,
    created_at, updated_at
  ) VALUES
    ('c1000001-0000-4000-8000-000000000001', v_tenant, 'a8090b14-288e-4544-9006-069230c4c333', 'LST-1001', 'maitama-duplex-for-sale', 'Maitama Duplex for Sale', 'Premium duplex in Maitama', 'Spacious duplex with garden and parking.', 'sale', 'published', 265000000, NULL, 'NGN', true, NOW() - INTERVAL '3 days', NOW() + INTERVAL '90 days', NOW(), NOW()),
    ('c1000001-0000-4000-8000-000000000002', v_tenant, 'b1000001-0000-4000-8000-000000000001', 'LST-1002', 'lekki-2br-rent', 'Lekki 2BR — For Rent', 'Monthly rent in Lekki Phase 1', 'Furnished optional. Agent tours on weekdays.', 'rent', 'published', NULL, 2800000, 'NGN', false, NOW() - INTERVAL '2 days', NOW() + INTERVAL '120 days', NOW(), NOW()),
    ('c1000001-0000-4000-8000-000000000003', v_tenant, 'b1000001-0000-4000-8000-000000000002', 'LST-1003', 'vi-penthouse-sale', 'Victoria Island Penthouse', 'Turn-key penthouse listing', 'High-rise luxury with concierge.', 'sale', 'published', 420000000, NULL, 'NGN', true, NOW() - INTERVAL '1 day', NOW() + INTERVAL '60 days', NOW(), NOW()),
    ('c1000001-0000-4000-8000-000000000004', v_tenant, 'b1000001-0000-4000-8000-000000000003', 'LST-1004', 'ikeja-retail-lease', 'Ikeja Retail Space', 'Lease a ground-floor unit', 'Ideal for showroom or boutique.', 'lease', 'published', NULL, 1500000, 'NGN', false, NOW(), NOW() + INTERVAL '180 days', NOW(), NOW()),
    ('c1000001-0000-4000-8000-000000000005', v_tenant, 'b1000001-0000-4000-8000-000000000004', 'LST-1005', 'banana-island-sale', 'Banana Island Duplex', 'Waterfront sale', 'One of four units in the portfolio.', 'sale', 'published', 950000000, NULL, 'NGN', false, NOW(), NOW() + INTERVAL '90 days', NOW(), NOW()),
    ('c1000001-0000-4000-8000-000000000006', v_tenant, 'b1000001-0000-4000-8000-000000000005', 'LST-1006', 'yaba-studio-rent', 'Yaba Studio for Rent', 'Affordable city studio', 'Walking distance to tech hubs.', 'rent', 'published', NULL, 850000, 'NGN', false, NOW(), NOW() + INTERVAL '45 days', NOW(), NOW()),
    ('c1000001-0000-4000-8000-000000000007', v_tenant, 'b1000001-0000-4000-8000-000000000006', 'LST-1007', 'gwarinpa-terrace-rent', 'Gwarinpa Terrace — Rent', 'Family terrace in gated estate', 'Includes borehole and security.', 'rent', 'published', NULL, 3200000, 'NGN', false, NOW(), NOW() + INTERVAL '75 days', NOW(), NOW()),
    ('c1000001-0000-4000-8000-000000000008', v_tenant, 'b1000001-0000-4000-8000-000000000007', 'LST-1008', 'apapa-warehouse-rent', 'Apapa Warehouse', 'Logistics space for rent', 'Loading bay and 24h access.', 'rent', 'published', NULL, 4500000, 'NGN', false, NOW(), NOW() + INTERVAL '120 days', NOW(), NOW()),
    ('c1000001-0000-4000-8000-000000000009', v_tenant, 'b1000001-0000-4000-8000-000000000008', 'LST-1009', 'asokoro-duplex-sale', 'Asokoro Duplex for Sale', 'Diplomatic zone home', 'Fully fitted kitchen and gym.', 'sale', 'published', 380000000, NULL, 'NGN', true, NOW(), NOW() + INTERVAL '100 days', NOW(), NOW()),
    ('c1000001-0000-4000-8000-000000000010', v_tenant, 'b1000001-0000-4000-8000-000000000009', 'LST-1010', 'magodo-3br-rent', 'Magodo 3BR Flat', 'Rent — Magodo Isheri', 'Quiet block, assigned parking.', 'rent', 'published', NULL, 1900000, 'NGN', false, NOW(), NOW() + INTERVAL '60 days', NOW(), NOW())
  ON CONFLICT (id) DO NOTHING;
END $$;