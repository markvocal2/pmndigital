import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsISO8601,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateSettingsDto {
  @IsOptional() @IsString() @MaxLength(120) siteName?: string;
  @IsOptional() @IsString() @MaxLength(120) siteNameEn?: string;
  @IsOptional() @IsString() @MaxLength(240) tagline?: string;
  @IsOptional() @IsString() @MaxLength(500) logoLightUrl?: string;
  @IsOptional() @IsString() @MaxLength(500) logoDarkUrl?: string;
  @IsOptional() @IsInt() @Min(8) @Max(200) logoHeight?: number;
  @IsOptional() @IsString() @MaxLength(500) faviconUrl?: string;
  @IsOptional() @IsString() @MaxLength(500) ogDefaultUrl?: string;
  @IsOptional() @IsString() @MaxLength(64) timezone?: string;
  @IsOptional() @IsString() @MaxLength(10) defaultLocale?: string;
  @IsOptional() @IsIn(['light', 'dark']) themeDefault?: string;
  @IsOptional() @IsString() @MaxLength(160) contactEmail?: string;
  @IsOptional() @IsString() @MaxLength(60) contactPhone?: string;
  @IsOptional() @IsString() @MaxLength(300) contactAddress?: string;
  @IsOptional() @IsNumber() geoLat?: number;
  @IsOptional() @IsNumber() geoLng?: number;
  @IsOptional() @IsString() @MaxLength(500) mapUrl?: string;
  @IsOptional() @IsObject() socials?: Record<string, unknown>;
  @IsOptional() @IsString() @MaxLength(160) defaultMetaTitle?: string;
  @IsOptional() @IsString() @MaxLength(320) defaultMetaDesc?: string;
  @IsOptional() @IsString() @MaxLength(320) defaultKeywords?: string;
  @IsOptional() @IsString() @MaxLength(40) gaId?: string;
  @IsOptional() @IsString() @MaxLength(40) gtmId?: string;
  @IsOptional() @IsBoolean() maintenanceMode?: boolean;
  @IsOptional() @IsObject() extra?: Record<string, unknown>;
}

export class UpdateHomeDto {
  @IsOptional() @IsObject() data?: Record<string, unknown>;
  @IsOptional() @IsObject() seo?: Record<string, unknown>;
}

export class ArticleDto {
  @IsString({ message: 'กรุณากรอกหัวข้อบทความ' })
  @MinLength(1, { message: 'กรุณากรอกหัวข้อบทความ' })
  @MaxLength(200, { message: 'หัวข้อยาวเกิน 200 ตัวอักษร' })
  title: string;
  @IsString() @Matches(/^[a-z0-9฀-๿-]+$/, { message: 'slug ใช้ได้เฉพาะ a-z, 0-9, อักษรไทย และ -' })
  @MaxLength(160, { message: 'slug ยาวเกิน 160 ตัวอักษร' })
  slug: string;
  @IsOptional() @IsString() @MaxLength(400, { message: 'เกริ่นนำ (excerpt) ยาวเกิน 400 ตัวอักษร' }) excerpt?: string;
  @IsOptional() @IsString() bodyMarkdown?: string;
  @IsOptional() @IsString() @MaxLength(300000, { message: 'เนื้อหาบทความยาวเกิน 300,000 ตัวอักษร' }) bodyHtml?: string;
  @IsOptional() @IsString() @MaxLength(500) coverImageUrl?: string;
  /**
   * Optional YouTube link shown on the article page. Only the host is enforced here —
   * the 11-char id is pulled out at render time by youtubeId(), so an unusual-but-valid
   * YouTube URL shape never blocks a save. Empty string clears it.
   */
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'ลิงก์ YouTube ยาวเกิน 500 ตัวอักษร' })
  @Matches(/^$|^https?:\/\/([\w-]+\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be)\/.+/i, {
    message: 'ลิงก์ YouTube ไม่ถูกต้อง (ต้องเป็น youtube.com หรือ youtu.be)',
  })
  youtubeUrl?: string;
  @IsOptional() @IsIn(['DRAFT', 'PUBLISHED']) status?: string;
  /**
   * When the article goes live. A PUBLISHED row whose publishedAt is still in the future is
   * "scheduled": saved and visible in admin, hidden from every public read until then.
   * Omit entirely to keep the legacy behaviour (stamped on first publish).
   */
  @IsOptional() @IsISO8601({}, { message: 'เวลาเผยแพร่ไม่ถูกต้อง' }) publishedAt?: string | null;
  @IsOptional() @IsInt() categoryId?: number | null;
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @IsOptional() @IsString() @MaxLength(200, { message: 'Meta Title ยาวเกิน 200 ตัวอักษร' }) metaTitle?: string;
  @IsOptional() @IsString() @MaxLength(400, { message: 'Meta Description ยาวเกิน 400 ตัวอักษร' }) metaDesc?: string;
  @IsOptional() @IsString() @MaxLength(500) canonicalUrl?: string;
  @IsOptional() @IsString() @MaxLength(500) ogImageUrl?: string;
  @IsOptional() @IsBoolean() noindex?: boolean;
  @IsOptional() @IsString() @MaxLength(160, { message: 'Focus Keyphrase ยาวเกิน 160 ตัวอักษร' }) keyphrase?: string;
  @IsOptional() @IsArray() faq?: { q: string; a: string }[];
  @IsOptional() @IsArray() @IsString({ each: true }) takeaways?: string[];
  @IsOptional() @IsString() @MaxLength(40) schemaType?: string;
}

export class CategoryDto {
  @IsString() @Matches(/^[a-z0-9฀-๿-]+$/) @MaxLength(60) slug: string;
  @IsString() @MinLength(1) @MaxLength(120) name: string;
  @IsOptional() @IsString() @MaxLength(120) nameEn?: string;
}

/** Multipart fields that travel with each piece of a chunked media upload (all strings on the wire). */
export class MediaChunkDto {
  @IsString() @Matches(/^[A-Za-z0-9-]{8,64}$/) uploadId: string;
  @IsString() @Matches(/^\d{1,12}$/) offset: string;
  @IsString() @Matches(/^\d{1,12}$/) size: string;
  @IsIn(['0', '1']) last: string;
  @IsOptional() @IsString() @MaxLength(255) name?: string;
  @IsOptional() @IsString() @MaxLength(120) type?: string;
}

/** Shown under the form, so it is written for the visitor. */
const LEAD_PHONE_MSG = 'กรุณากรอกเบอร์โทรติดต่อ (ตัวเลขอย่างน้อย 9 หลัก)';

export class CreateLeadDto {
  @IsIn(['REGISTER', 'CONTACT']) type: string;
  @IsString() @MinLength(1) @MaxLength(120) name: string;
  @IsEmail() @MaxLength(160) email: string;
  // Required: up to 40 characters holding at least 9 digits — "081-234-5678", "+66 81 234 5678", "02-123-4567 ต่อ 12".
  @IsString({ message: LEAD_PHONE_MSG })
  @Matches(/^(?=[\s\S]{1,40}$)(?:\D*\d){9,}\D*$/, { message: LEAD_PHONE_MSG })
  phone: string;
  @IsOptional() @IsString() @MaxLength(160) company?: string;
  @IsOptional() @IsString() @MaxLength(160) service?: string;
  @IsOptional() @IsString() @MaxLength(4000) message?: string;
  @IsOptional() @IsString() @MaxLength(60) source?: string;
  @IsOptional() @IsString() @MaxLength(40) couponCode?: string;
  @IsOptional() @IsString() @MaxLength(200) hp?: string; // honeypot
}

export class LeadStatusDto {
  @IsIn(['NEW', 'CONTACTED', 'CLOSED']) status: string;
}

export class TestMailDto {
  @IsEmail() @MaxLength(160) to: string;
}

export class CreateCommentDto {
  @IsString() @MinLength(1) @MaxLength(80) authorName: string;
  @IsOptional() @IsEmail() @MaxLength(160) authorEmail?: string;
  @IsString() @MinLength(1) @MaxLength(2000) body: string;
  @IsOptional() @IsString() @MaxLength(200) hp?: string; // honeypot
}

export class CommentStatusDto {
  @IsIn(['PENDING', 'APPROVED', 'REJECTED']) status: string;
}

/* ---------------- Promotions & Coupons ---------------- */
export class PromotionDto {
  @IsString() @MinLength(1) @MaxLength(200) title: string;
  @IsOptional() @IsString() @MaxLength(300) subtitle?: string | null;
  @IsOptional() @IsString() @MaxLength(4000) description?: string | null;
  @IsOptional() @IsString() @MaxLength(60) badge?: string | null;
  @IsOptional() @IsIn(['PERCENT', 'FIXED', 'BUNDLE', 'FREE', 'OTHER']) discountType?: string;
  @IsOptional() @IsNumber() discountValue?: number | null;
  @IsOptional() @IsNumber() originalPrice?: number | null;
  @IsOptional() @IsNumber() finalPrice?: number | null;
  @IsOptional() @IsString() @MaxLength(40) priceUnit?: string | null;
  @IsOptional() @IsString() @MaxLength(500) imageUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(80) ctaText?: string | null;
  @IsOptional() @IsString() @MaxLength(500) ctaUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(40) couponCode?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) terms?: string | null;
  @IsOptional() @IsString() @MaxLength(20) highlightColor?: string | null;
  @IsOptional() @IsString() @MaxLength(40) startsAt?: string | null;
  @IsOptional() @IsString() @MaxLength(40) endsAt?: string | null;
  @IsOptional() @IsBoolean() active?: boolean;
  @IsOptional() @IsBoolean() featured?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

export class PromotionStateDto {
  @IsOptional() @IsBoolean() active?: boolean;
  @IsOptional() @IsBoolean() featured?: boolean;
}

export class CouponDto {
  @IsString() @Matches(/^[A-Za-z0-9_-]{2,40}$/, { message: 'code ใช้ได้เฉพาะ A-Z, 0-9, _ และ -' })
  code: string;
  @IsOptional() @IsString() @MaxLength(300) description?: string | null;
  @IsIn(['PERCENT', 'FIXED']) discountType: string;
  @IsNumber() @Min(0) discountValue: number;
  @IsOptional() @IsInt() @Min(1) maxRedemptions?: number | null;
  @IsOptional() @IsInt() @Min(1) perEmailLimit?: number | null;
  @IsOptional() @IsNumber() @Min(0) minPurchase?: number | null;
  @IsOptional() @IsInt() promotionId?: number | null;
  @IsOptional() @IsString() @MaxLength(40) startsAt?: string | null;
  @IsOptional() @IsString() @MaxLength(40) endsAt?: string | null;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class CouponStateDto {
  @IsOptional() @IsBoolean() active?: boolean;
}

export class ValidateCouponDto {
  @IsString() @MaxLength(40) code: string;
  @IsOptional() @IsEmail() @MaxLength(160) email?: string;
}

/* ---------------- Analytics (public view beacon body) ---------------- */
export class ViewEventDto {
  @IsOptional() @IsString() @MaxLength(2048) referrer?: string;
  @IsOptional() @IsString() @MaxLength(512) path?: string;
  @IsOptional() @IsString() @MaxLength(120) utmSource?: string;
  @IsOptional() @IsString() @MaxLength(120) utmMedium?: string;
  @IsOptional() @IsString() @MaxLength(120) utmCampaign?: string;
}
