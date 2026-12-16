-- Infos pratiques affichées sur le site, saisies par les propriétaires.
ALTER TABLE "PropertySettings" ADD COLUMN "nearbyShops" TEXT;
ALTER TABLE "PropertySettings" ADD COLUMN "parkingInfo" TEXT;
-- Les horaires par défaut ne sont publiés qu'après confirmation par les propriétaires.
ALTER TABLE "PropertySettings" ADD COLUMN "stayTimesConfirmed" BOOLEAN NOT NULL DEFAULT false;
