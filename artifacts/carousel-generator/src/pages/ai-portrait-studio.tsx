import React, { useState, useCallback, useRef, useEffect } from "react";
import { Link } from "wouter";
import ExportToCanvaButton from "@/components/export-to-canva";
import { usePresets } from "@/lib/use-presets";
import { XmasDecsPanel } from "@/components/xmas-decs-panel";
import JSZip from "jszip";
import {
  Sparkles, Upload, X, Check, Download, RefreshCcw, Loader2, AlertCircle,
  Clock, BookImage, ChevronDown, ChevronUp, Link2, Film, Play,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ApprovedImagesPicker from "@/components/approved-images-picker";

const BASE = import.meta.env.BASE_URL;

const CAMERA_MOTION_OPTIONS = [
  { value: "cinematic-drift", label: "Cinematic drift" },
  { value: "slow-pan-left",   label: "Pan — left to right" },
  { value: "slow-pan-right",  label: "Pan — right to left" },
  { value: "dolly-in",        label: "Dolly in" },
  { value: "dolly-out",       label: "Dolly out" },
  { value: "tilt-up",         label: "Tilt up" },
] as const;

type MotionJobState = {
  jobId: string;
  status: string;
  progress: number;
  message: string;
  videoUrl?: string;
  libraryId?: number;
  error?: string;
};

type CardStatus = "idle" | "generating" | "success" | "failed" | "rate-limited";
type AspectRatio = "1:1" | "3:4" | "9:16";

interface CardState {
  scenarioId: string;
  status: CardStatus;
  portraitId?: number;
  outputImageUrl?: string;
  originalImageUrl?: string;
  failureReason?: string;
  retryAfter?: number;
}

interface AiSourcePhoto {
  id: number;
  clientName: string;
  photoUrl: string;
  notes: string;
  uploadedAt: string;
}

interface PhotoStudioPreset {
  id: string;
  name: string;
  hasColour: boolean;
  hasOutfit?: boolean;
}

const NEW_PORTRAITS_PRESETS: PhotoStudioPreset[] = [
  { id: "np-01", name: "Studio Mono, Direct Gaze", hasColour: true },
  { id: "np-02", name: "Studio Mono, Close Crop", hasColour: false },
  { id: "np-03", name: "Studio Colour, Approachable Clinical", hasColour: true },
  { id: "np-04", name: "Studio Colour, Confident Stance", hasColour: false },
  { id: "np-05", name: "Studio Mono, Profile Turn", hasColour: false },
  { id: "np-06", name: "Coffee Shop Candid Mono", hasColour: true },
  { id: "np-07", name: "Coffee Shop Colour Warm", hasColour: false },
  { id: "np-08", name: "Coffee Shop Approachable Clinical", hasColour: true },
  { id: "np-09", name: "Coffee Shop Mono Editorial", hasColour: false },
  { id: "np-10", name: "Sofa Colour Relaxed", hasColour: false },
  { id: "np-11", name: "Sofa Mono Intimate", hasColour: false },
  { id: "np-12", name: "Sofa Approachable Clinical", hasColour: true },
  { id: "np-13", name: "Sofa Mono Editorial Recline", hasColour: false },
  { id: "np-14", name: "Studio Colour Close Crop Eyes", hasColour: false },
  { id: "np-15", name: "Smart Clothes Walking, Studio", hasColour: false },
  { id: "np-16", name: "Scrubs Corridor Candid", hasColour: true },
  { id: "np-17", name: "Studio Mono Seated Stool", hasColour: false },
  { id: "np-18", name: "Coffee Shop Mono Reading", hasColour: false },
  { id: "np-19", name: "Studio Colour Confident Clinical", hasColour: true },
  { id: "np-20", name: "Sofa Colour Editorial Wide", hasColour: false },
];

const HOMEWORK_SHOTS_PRESETS: PhotoStudioPreset[] = [
  { id: "hw-01", name: "Point Down (Both Hands)", hasColour: true },
  { id: "hw-02", name: "Point To The Side", hasColour: true },
  { id: "hw-03", name: "Point Behind/Beside", hasColour: true },
  { id: "hw-04", name: "Point Up (Both Hands)", hasColour: true },
  { id: "hw-05", name: "Hold Up Tablet", hasColour: true },
  { id: "hw-06", name: "Hands On Hips", hasColour: true },
  { id: "hw-07", name: "Arms Crossed", hasColour: true },
  { id: "hw-08", name: "Friendly Wave", hasColour: true },
  { id: "hw-09", name: "Thinking Pose", hasColour: true },
  { id: "hw-10", name: "Double Thumbs Up", hasColour: true },
  { id: "hw-11", name: "Shh Secret Tip", hasColour: true },
  { id: "hw-12", name: "Product Showcase", hasColour: true },
  { id: "hw-13", name: "Seated With Clipboard", hasColour: true },
  { id: "hw-14", name: "Candid Laugh Over Shoulder", hasColour: true },
  { id: "hw-15", name: "Heart Hands", hasColour: true },
  { id: "hw-16", name: "Presenting Gesture", hasColour: true },
  { id: "hw-17", name: "Walking Towards Camera", hasColour: true },
  { id: "hw-18", name: "Applying Product", hasColour: true },
  { id: "hw-19", name: "Before and After Reveal", hasColour: true },
  { id: "hw-20", name: "Casual Lean", hasColour: true },
];

const WINTER_WOOLIES_PRESETS: PhotoStudioPreset[] = [
  { id: "ww-01", name: "Cream Cowl Clinic Desk", hasColour: false },
  { id: "ww-02", name: "Grey Off-Shoulder Armchair", hasColour: false },
  { id: "ww-03", name: "Mustard Cable Knit Treatment Room", hasColour: false },
  { id: "ww-04", name: "Sage Cowl Sofa", hasColour: false },
  { id: "ww-05", name: "Black Jumper Dress Clinic", hasColour: false },
  { id: "ww-06", name: "Grey Cable Knit Armchair", hasColour: false },
  { id: "ww-07", name: "Brown Off-Shoulder Sofa", hasColour: false },
  { id: "ww-08", name: "Grey Cowl Consultation Room", hasColour: false },
  { id: "ww-09", name: "Black Oversized Fireplace", hasColour: false },
  { id: "ww-10", name: "Cream Jumper Dress Window Seat", hasColour: false },
  { id: "ww-11", name: "Mustard Cowl Clinic Laptop", hasColour: false },
  { id: "ww-12", name: "Mustard Off-Shoulder Tea Sofa", hasColour: false },
  { id: "ww-13", name: "Sage Chunky Corridor", hasColour: false },
  { id: "ww-14", name: "Black Cowl Reading Nook", hasColour: false },
  { id: "ww-15", name: "Brown Jumper Dress Chaise", hasColour: false },
  { id: "ww-16", name: "Brown Cowl Clinic Entrance", hasColour: false },
  { id: "ww-17", name: "Sage Off-Shoulder Sofa Blanket", hasColour: false },
  { id: "ww-18", name: "Black Chunky Waiting Area", hasColour: false },
  { id: "ww-19", name: "Cream Off-Shoulder Velvet Armchair", hasColour: false },
  { id: "ww-20", name: "Brown Jumper Dress Herringbone Sofa", hasColour: false },
];

const DINLEYS_PRESETS: PhotoStudioPreset[] = [
  { id: "dn-01", name: "Scrubs Corridor Side By Side", hasColour: false },
  { id: "dn-02", name: "Scrubs Desk Planning", hasColour: false },
  { id: "dn-03", name: "Scrubs Treatment Room", hasColour: false },
  { id: "dn-04", name: "Scrubs Reception Laugh", hasColour: false },
  { id: "dn-05", name: "Scrubs Arms Folded Lean", hasColour: false },
  { id: "dn-06", name: "Coffee Shop Table", hasColour: false },
  { id: "dn-07", name: "Coffee Shop Doorway", hasColour: false },
  { id: "dn-08", name: "Sofa Mugs And Blanket", hasColour: false },
  { id: "dn-09", name: "Sofa Reading Arm Perch", hasColour: false },
  { id: "dn-10", name: "Kitchen Island Planning", hasColour: false },
  { id: "dn-11", name: "Frosty Park Walk", hasColour: false },
  { id: "dn-12", name: "Winter Coats Cobbled Street", hasColour: false },
  { id: "dn-13", name: "Christmas Market Hot Chocolate", hasColour: false },
  { id: "dn-14", name: "Fireside Jumpers", hasColour: false },
  { id: "dn-15", name: "Snowy Path Wellies", hasColour: false },
  { id: "dn-16", name: "Studio Navy Blazers", hasColour: false },
  { id: "dn-17", name: "Studio Lisa Headshot", hasColour: false },
  { id: "dn-18", name: "Studio Justin Headshot", hasColour: false },
  { id: "dn-19", name: "Studio Stools Leaning In", hasColour: false },
  { id: "dn-20", name: "Studio Back To Back", hasColour: false },
  { id: "dn-21", name: "Artistic Rembrandt Window Light", hasColour: false },
  { id: "dn-22", name: "Artistic Black And White Film", hasColour: false },
  { id: "dn-23", name: "Artistic Golden Hour Field", hasColour: false },
  { id: "dn-24", name: "Artistic Window Silhouette Profile", hasColour: false },
  { id: "dn-25", name: "Artistic Rainy Window Reflection", hasColour: false },
  { id: "dn-26", name: "Artistic Oil Painting Style", hasColour: false },
  { id: "dn-27", name: "Artistic Dramatic Spotlight", hasColour: false },
  { id: "dn-28", name: "Artistic Double Exposure Woodland", hasColour: false },
  { id: "dn-29", name: "Artistic Studio Smoke And Shadow", hasColour: false },
  { id: "dn-30", name: "Artistic Gallery Wall Candid", hasColour: false },
];

const ACADEMY_PRESETS: PhotoStudioPreset[] = [
  { id: "ac-01", name: "The expert educator", hasColour: false },
  { id: "ac-02", name: "Facial anatomy masterclass", hasColour: false },
  { id: "ac-03", name: "The presentation board", hasColour: false },
  { id: "ac-04", name: "Venus system demonstration", hasColour: false },
  { id: "ac-05", name: "Hands-on teaching", hasColour: false },
  { id: "ac-06", name: "The intimate delegate discussion", hasColour: false },
  { id: "ac-07", name: "The authority portrait", hasColour: false },
  { id: "ac-08", name: "Over-the-shoulder teaching moment", hasColour: false },
  { id: "ac-09", name: "The mentor", hasColour: false },
  { id: "ac-10", name: "The academy founder", hasColour: false },
];

const ROCK_GRANNY_PRESETS: PhotoStudioPreset[] = [
  { id: "rg-01", name: "The woman in the doorway", hasColour: false },
  { id: "rg-02", name: "Backstage, five minutes to curtain", hasColour: false },
  { id: "rg-03", name: "The laugh she couldn’t hold in", hasColour: false },
  { id: "rg-04", name: "Over the shoulder", hasColour: false },
  { id: "rg-05", name: "The slow exhale", hasColour: false },
  { id: "rg-06", name: "The passenger seat", hasColour: false },
  { id: "rg-07", name: "In the dressing-room mirror", hasColour: false },
  { id: "rg-08", name: "The record-shop regular", hasColour: false },
  { id: "rg-09", name: "Into the wind", hasColour: false },
  { id: "rg-10", name: "The last frame of the night", hasColour: false },
];

const ROCK_GRANNY_COLOUR_PRESETS: PhotoStudioPreset[] = [
  { id: "rgc-01", name: "The tour bus window", hasColour: false },
  { id: "rgc-02", name: "Neon on the pavement", hasColour: false },
  { id: "rgc-03", name: "The festival field", hasColour: false },
  { id: "rgc-04", name: "The launderette at midnight", hasColour: false },
  { id: "rgc-05", name: "Sunset on the bonnet", hasColour: false },
  { id: "rgc-06", name: "The guitar shop", hasColour: false },
  { id: "rgc-07", name: "The red velvet booth", hasColour: false },
  { id: "rgc-08", name: "The seaside arcade", hasColour: false },
  { id: "rgc-09", name: "The flyer wall", hasColour: false },
  { id: "rgc-10", name: "Golden hour on the fire escape", hasColour: false },
];

const SAME_ROOM_PRESETS: PhotoStudioPreset[] = [
  { id: "sr-01", name: "Arms Folded", hasColour: false },
  { id: "sr-02", name: "Holding A Syringe Tray", hasColour: false },
  { id: "sr-03", name: "Laughing Mid Chat", hasColour: false },
  { id: "sr-04", name: "Hand On Hip", hasColour: false },
  { id: "sr-05", name: "Looking Pensive", hasColour: false },
];

const BAILEY_PRESETS: PhotoStudioPreset[] = [
  { id: "bl-01", name: "The Iconic Bailey", hasColour: false },
  { id: "bl-02", name: "The Quiet Authority", hasColour: false },
  { id: "bl-03", name: "The Close Confession", hasColour: false },
  { id: "bl-04", name: "The Profile", hasColour: false },
  { id: "bl-05", name: "The Wind Machine", hasColour: false },
  { id: "bl-06", name: "The Low Angle", hasColour: false },
  { id: "bl-07", name: "The Thinker", hasColour: false },
  { id: "bl-08", name: "The Shadow Portrait", hasColour: false },
  { id: "bl-09", name: "The Unguarded Moment", hasColour: false },
  { id: "bl-10", name: "The Wind And Light", hasColour: false },
  { id: "bl-11", name: "The Editorial Seated Portrait", hasColour: false },
  { id: "bl-12", name: "The Direct Gaze", hasColour: false },
  { id: "bl-13", name: "The Over-The-Shoulder", hasColour: false },
  { id: "bl-14", name: "The Cinematic Pause", hasColour: false },
  { id: "bl-15", name: "The Storm", hasColour: false },
  { id: "bl-16", name: "The Soft Focus Moment", hasColour: false },
  { id: "bl-17", name: "The Strong Silhouette", hasColour: false },
  { id: "bl-18", name: "The Intimate Portrait", hasColour: false },
  { id: "bl-19", name: "The Light Catcher", hasColour: false },
  { id: "bl-20", name: "The Final Wind Portrait", hasColour: false },
];

const HALLOWEEN_PRESETS: PhotoStudioPreset[] = [
  { id: "hl-01", name: "Ghost Stories Candlelit Treatment Room", hasColour: false },
  { id: "hl-02", name: "Halloween 1992 Witch Hat", hasColour: false },
  { id: "hl-03", name: "Hot Flush Handheld Fan", hasColour: false },
  { id: "hl-04", name: "Horror Film Sofa Popcorn", hasColour: false },
  { id: "hl-05", name: "Witch's Cauldron Skincare", hasColour: false },
  { id: "hl-06", name: "Pumpkin Carving With A Plan", hasColour: false },
  { id: "hl-07", name: "Sheet Mask Sunday Door", hasColour: false },
  { id: "hl-08", name: "Face Behind The Costume", hasColour: false },
];

const NEW_XMAS_PRESETS: PhotoStudioPreset[] = [
  { id: "nx-01", name: "Wrapped Up Gift Wrap Editorial", hasColour: false },
  { id: "nx-02", name: "Bauble Halo Beauty Close Up", hasColour: false },
  { id: "nx-03", name: "Knit Hat And Scarf Snow Window", hasColour: false },
  { id: "nx-04", name: "Tree Glow Moody Room", hasColour: false },
  { id: "nx-05", name: "Velvet Bow Dark Studio", hasColour: false },
  { id: "nx-06", name: "Fireside Luxe Armchair", hasColour: false },
  { id: "nx-07", name: "Mirror Bauble Macro", hasColour: false },
  { id: "nx-08", name: "Ribbon Couture Seamless", hasColour: false },
  { id: "nx-09", name: "Frosted Window Wreath", hasColour: false },
  { id: "nx-10", name: "Gift Box Giggle", hasColour: false },
];

const TWEAKED_XMAS_PRESETS: PhotoStudioPreset[] = [
  { id: "tx-01", name: "Leopard Tree Queen", hasColour: false },
  { id: "tx-02", name: "Hot Pink Tinsel Boa", hasColour: false },
  { id: "tx-03", name: "Stocking Filler", hasColour: false },
  { id: "tx-04", name: "Bauble Wink", hasColour: false },
  { id: "tx-05", name: "Gift Wrap Glam", hasColour: false },
  { id: "tx-06", name: "Leopard Santa Hat Selfie", hasColour: false },
  { id: "tx-07", name: "Cocktail O'Clock", hasColour: false },
  { id: "tx-08", name: "Sofa Slump", hasColour: false },
  { id: "tx-09", name: "Wreath Door Welcome", hasColour: false },
  { id: "tx-10", name: "Tinsel Halo", hasColour: false },
  { id: "tx-11", name: "Pink Fireplace Fabulous", hasColour: false },
  { id: "tx-12", name: "Leopard Pyjama Morning", hasColour: false },
  { id: "tx-13", name: "Snow Globe Moment", hasColour: false },
  { id: "tx-14", name: "Cracker Pull", hasColour: false },
  { id: "tx-15", name: "Hot Pink Tree Hugger", hasColour: false },
  { id: "tx-16", name: "Window Shopping Chic", hasColour: false },
  { id: "tx-17", name: "Bubbles And Baubles", hasColour: false },
  { id: "tx-18", name: "Reindeer Antlers Diva", hasColour: false },
  { id: "tx-19", name: "Kitchen Bake Off", hasColour: false },
  { id: "tx-20", name: "Midnight Party Finale", hasColour: false },
];

const TIMELESS_XMAS_PRESETS: PhotoStudioPreset[] = [
  { id: "tm-01", name: "Silver Tree Elegance", hasColour: false },
  { id: "tm-02", name: "Silver Bauble Close Up", hasColour: false },
  { id: "tm-03", name: "Velvet Cocktail Dress", hasColour: false },
  { id: "tm-04", name: "White Snow Window", hasColour: false },
  { id: "tm-05", name: "Silver Gift Wrap", hasColour: false },
  { id: "tm-06", name: "Staircase Glamour", hasColour: false },
  { id: "tm-07", name: "Champagne Toast", hasColour: false },
  { id: "tm-08", name: "Fireside Black Coat", hasColour: false },
  { id: "tm-09", name: "Snowy Street Tailored", hasColour: false },
  { id: "tm-10", name: "Silver Tinsel Halo", hasColour: false },
  { id: "tm-11", name: "Armchair Reading", hasColour: false },
  { id: "tm-12", name: "Laughing In The Snow", hasColour: false },
  { id: "tm-13", name: "Table Setting Host", hasColour: false },
  { id: "tm-14", name: "Silver Sparkle Party", hasColour: false },
  { id: "tm-15", name: "Wreath Door Welcome", hasColour: false },
  { id: "tm-16", name: "One Bauble Profile", hasColour: false },
  { id: "tm-17", name: "Morning Pyjamas", hasColour: false },
  { id: "tm-18", name: "Mirror Moment", hasColour: false },
  { id: "tm-19", name: "Baking Day", hasColour: false },
  { id: "tm-20", name: "Midnight Finale", hasColour: false },
];

const HAPPYFACE_XMAS_PRESETS: PhotoStudioPreset[] = [
  { id: "hf-01", name: "Gold Fan Tree", hasColour: false },
  { id: "hf-02", name: "Marble Staircase", hasColour: false },
  { id: "hf-03", name: "Deco Bar Cocktail", hasColour: false },
  { id: "hf-04", name: "Sunburst Mirror", hasColour: false },
  { id: "hf-05", name: "Velvet Armchair", hasColour: false },
  { id: "hf-06", name: "Elevator Doors", hasColour: false },
  { id: "hf-07", name: "Bauble Beauty", hasColour: false },
  { id: "hf-08", name: "Gift Wrapping", hasColour: false },
  { id: "hf-09", name: "Champagne Tower", hasColour: false },
  { id: "hf-10", name: "Arched Window Dusk", hasColour: false },
  { id: "hf-11", name: "Grand Piano", hasColour: false },
  { id: "hf-12", name: "Laughing On The Stairs", hasColour: false },
  { id: "hf-13", name: "Fireside Deco", hasColour: false },
  { id: "hf-14", name: "Christmas Table Host", hasColour: false },
  { id: "hf-15", name: "Stepped Arch Entrance", hasColour: false },
  { id: "hf-16", name: "One Bauble Profile", hasColour: false },
  { id: "hf-17", name: "Velvet Sofa", hasColour: false },
  { id: "hf-18", name: "Cracker Pull", hasColour: false },
  { id: "hf-19", name: "Marble Corridor Stride", hasColour: false },
  { id: "hf-20", name: "Midnight Finale", hasColour: false },
];

const TEVIOT_XMAS_PRESETS: PhotoStudioPreset[] = [
  { id: "tv-01", name: "Turquoise Tree Glamour", hasColour: false },
  { id: "tv-02", name: "Purple Velvet Close Up", hasColour: false },
  { id: "tv-03", name: "Marble Gift Wrapping", hasColour: false },
  { id: "tv-04", name: "Staircase Evening Gown", hasColour: false },
  { id: "tv-05", name: "Champagne Toast", hasColour: false },
  { id: "tv-06", name: "Fireside Cashmere", hasColour: false },
  { id: "tv-07", name: "Snowy Window Dusk", hasColour: false },
  { id: "tv-08", name: "Velvet Ribbon Couture", hasColour: false },
  { id: "tv-09", name: "Laughing With Presents", hasColour: false },
  { id: "tv-10", name: "Midnight Finale", hasColour: false },
];

const RYDERWEB_PRESETS: PhotoStudioPreset[] = [
  { id: "rw-01", name: "SPF", hasColour: false },
  { id: "rw-02", name: "Hands", hasColour: false },
  { id: "rw-03", name: "The Busy Woman", hasColour: false },
  { id: "rw-04", name: "Medical Grade vs High Street", hasColour: false },
  { id: "rw-05", name: "Lymphatic System", hasColour: false },
  { id: "rw-06", name: "Exosomes", hasColour: false },
  { id: "rw-07", name: "Polynucleotides", hasColour: false },
  { id: "rw-08", name: "Thread Veins On The Legs", hasColour: false },
  { id: "rw-09", name: "Why Doctor Led Matters", hasColour: false },
  { id: "rw-10", name: "Sun Damage, Age Spots And Melasma", hasColour: false },
  { id: "rw-11", name: "Less Is More", hasColour: false },
  { id: "rw-12", name: "Living With Rosacea", hasColour: false },
  { id: "rw-13", name: "Low Testosterone", hasColour: false },
  { id: "rw-14", name: "Scalp And Hair Growth", hasColour: false },
  { id: "rw-15", name: "IV Vitamin Therapy", hasColour: false },
  { id: "rw-16", name: "Microneedling", hasColour: false },
  { id: "rw-17", name: "Laser Genesis", hasColour: false },
];

const REALISTIC_XMAS_PRESETS: PhotoStudioPreset[] = [
  { id: "rx-01", name: "Tailored Black Tuxedo Blazer", hasColour: false },
  { id: "rx-02", name: "Satin Slip Dress Beauty", hasColour: false },
  { id: "rx-03", name: "Velvet Cocktail Dress", hasColour: false },
  { id: "rx-04", name: "Snowy Street Tailored Coat", hasColour: false },
  { id: "rx-05", name: "Hotel Lobby Glamour", hasColour: false },
  { id: "rx-06", name: "Red Lip Polo Neck", hasColour: false },
  { id: "rx-07", name: "Window Seat Cashmere", hasColour: false },
  { id: "rx-08", name: "Champagne Toast", hasColour: false },
  { id: "rx-09", name: "One Bauble Profile", hasColour: false },
  { id: "rx-10", name: "Laughing In Sequins", hasColour: false },
];

const NEW_XMAS_SWATCHES: { name: string; hex: string }[] = [
  { name: "red", hex: "#c8102e" }, { name: "emerald green", hex: "#0b6b4a" }, { name: "forest green", hex: "#1f4d2b" }, { name: "navy blue", hex: "#14213d" }, { name: "royal blue", hex: "#2a4fd6" }, { name: "hot pink", hex: "#ff1493" }, { name: "blush pink", hex: "#f4c2c2" }, { name: "burgundy", hex: "#6d0f2b" }, { name: "gold", hex: "#c9a227" }, { name: "silver", hex: "#c0c0c0" }, { name: "white", hex: "#ffffff" }, { name: "black", hex: "#111111" },
];

const XMAS_PRESETS: PhotoStudioPreset[] = [
  { id: "xm-01", name: "Scrubs Snowflake Corners", hasColour: true },
  { id: "xm-02", name: "Scrubs And Santa Hat Treatment Room", hasColour: true },
  { id: "xm-03", name: "Scrubs Tinsel Stethoscope", hasColour: true },
  { id: "xm-04", name: "Scrubs Holding A Wrapped Present", hasColour: true },
  { id: "xm-05", name: "Scrubs Beside The Clinic Tree", hasColour: true },
  { id: "xm-06", name: "Scrubs Reindeer Antlers", hasColour: true },
  { id: "xm-07", name: "Scrubs Presents On Reception Desk", hasColour: true },
  { id: "xm-08", name: "Scrubs Hot Chocolate Break", hasColour: true },
  { id: "xm-09", name: "Scrubs And Elf Hat Clipboard", hasColour: true },
  { id: "xm-10", name: "Scrubs Snowflake Window Clings", hasColour: true },
  { id: "xm-11", name: "Hat And Scarf Snowy Walk", hasColour: false },
  { id: "xm-12", name: "Hat And Scarf Christmas Market", hasColour: false },
  { id: "xm-13", name: "Cream Scarf And Berry Red Coat", hasColour: false },
  { id: "xm-14", name: "Tartan Scarf Snowfall", hasColour: false },
  { id: "xm-15", name: "Hat Scarf And Gloves Gift Wrapped", hasColour: false },
  { id: "xm-16", name: "Fluffy Earmuffs And Scarf", hasColour: false },
  { id: "xm-17", name: "Frosty Morning Dog Walk Style", hasColour: false },
  { id: "xm-18", name: "Santa Hat And Chunky Scarf", hasColour: false },
  { id: "xm-19", name: "Scarf Tied Over A Black Polo Neck", hasColour: false },
  { id: "xm-20", name: "Woolly Hat Hot Chocolate Steps", hasColour: false },
  { id: "xm-21", name: "Decorating The Tree", hasColour: false },
  { id: "xm-22", name: "Tree Lights On Evening", hasColour: false },
  { id: "xm-23", name: "Presents Under The Tree", hasColour: false },
  { id: "xm-24", name: "Wrapping Presents At The Table", hasColour: false },
  { id: "xm-25", name: "Presents Stacked Behind Her", hasColour: false },
  { id: "xm-26", name: "Holding A Bauble Up To The Camera", hasColour: false },
  { id: "xm-27", name: "Tree Topper Moment", hasColour: false },
  { id: "xm-28", name: "Gift Tag Writing", hasColour: false },
  { id: "xm-29", name: "Paper Snowflake Corners Cosy Jumper", hasColour: false },
  { id: "xm-30", name: "Wreath On The Door", hasColour: false },
  { id: "xm-31", name: "Christmas Jumper Sofa", hasColour: false },
  { id: "xm-32", name: "Matching Pyjamas Christmas Morning", hasColour: false },
  { id: "xm-33", name: "Gingerbread Baking Kitchen", hasColour: false },
  { id: "xm-34", name: "Mince Pie Taste Test", hasColour: false },
  { id: "xm-35", name: "Film Night Blanket And Fairy Lights", hasColour: false },
  { id: "xm-36", name: "Tea And Tinsel Kitchen Table", hasColour: false },
  { id: "xm-37", name: "Writing Christmas Cards", hasColour: false },
  { id: "xm-38", name: "Candle And Cashmere", hasColour: false },
  { id: "xm-39", name: "Slippers By The Fire", hasColour: false },
  { id: "xm-40", name: "Christmas Eve Tidy Up", hasColour: false },
  { id: "xm-41", name: "Party Dress Sparkle", hasColour: false },
  { id: "xm-42", name: "Velvet Blazer Festive Lunch", hasColour: false },
  { id: "xm-43", name: "Cracker Pulling", hasColour: false },
  { id: "xm-44", name: "Paper Crown Reading The Joke", hasColour: false },
  { id: "xm-45", name: "Mistletoe Doorway", hasColour: false },
  { id: "xm-46", name: "Secret Santa Reveal", hasColour: false },
  { id: "xm-47", name: "Bauble Earrings And Red Lipstick", hasColour: false },
  { id: "xm-48", name: "Snow Globe Moment", hasColour: false },
  { id: "xm-49", name: "Sparklers In The Garden", hasColour: false },
  { id: "xm-50", name: "Last Day Before Christmas Break", hasColour: false },
];

const XMAS_COUPLES_PRESETS: PhotoStudioPreset[] = [
  { id: "xc-01", name: "Scrubs Snowflake Corners", hasColour: false },
  { id: "xc-02", name: "Scrubs Santa Hats Treatment Room", hasColour: false },
  { id: "xc-03", name: "Scrubs Beside The Clinic Tree", hasColour: false },
  { id: "xc-04", name: "Scrubs Presents On Reception", hasColour: false },
  { id: "xc-05", name: "Scrubs Tinsel Corridor", hasColour: false },
  { id: "xc-06", name: "Scrubs Reindeer And Elf", hasColour: false },
  { id: "xc-07", name: "Scrubs Window Snowflakes", hasColour: false },
  { id: "xc-08", name: "Scrubs Hot Chocolate Break", hasColour: false },
  { id: "xc-09", name: "Hats And Scarves Snowy Walk", hasColour: false },
  { id: "xc-10", name: "Matching Scarves Christmas Market", hasColour: false },
  { id: "xc-11", name: "Snowfall Looking Up", hasColour: false },
  { id: "xc-12", name: "Frosty Morning Flask", hasColour: false },
  { id: "xc-13", name: "Decorating The Tree Together", hasColour: false },
  { id: "xc-14", name: "Tree Topper Teamwork", hasColour: false },
  { id: "xc-15", name: "Wrapping Presents Together", hasColour: false },
  { id: "xc-16", name: "Presents Under The Tree", hasColour: false },
  { id: "xc-17", name: "Christmas Jumpers Sofa", hasColour: false },
  { id: "xc-18", name: "Pyjamas Christmas Morning", hasColour: false },
  { id: "xc-19", name: "Gingerbread Kitchen", hasColour: false },
  { id: "xc-20", name: "Cracker Pull", hasColour: false },
  { id: "xc-21", name: "Film Night Blankets", hasColour: false },
  { id: "xc-22", name: "Writing Christmas Cards", hasColour: false },
  { id: "xc-23", name: "Fireside Cashmere", hasColour: false },
  { id: "xc-24", name: "Mistletoe Doorway", hasColour: false },
  { id: "xc-25", name: "Party Night Sparkle", hasColour: false },
  { id: "xc-26", name: "Velvet Festive Lunch", hasColour: false },
  { id: "xc-27", name: "Sparklers In The Garden", hasColour: false },
  { id: "xc-28", name: "Snow Globe Wonder", hasColour: false },
  { id: "xc-29", name: "Wreath On The Door", hasColour: false },
  { id: "xc-30", name: "Last Day Before The Break", hasColour: false },
];

const TWEAKED_PRESETS: PhotoStudioPreset[] = [
  { id: "tw-01", name: "Brew And Blanket", hasColour: false },
  { id: "tw-02", name: "Pumpkin Patch Queen", hasColour: false },
  { id: "tw-03", name: "Leopard Armchair Boss", hasColour: false },
  { id: "tw-04", name: "Kitchen Island Chat", hasColour: false },
  { id: "tw-05", name: "Doorstep Dolly", hasColour: false },
  { id: "tw-06", name: "Cosy Window Seat", hasColour: false },
  { id: "tw-07", name: "Walk And Talk", hasColour: false },
  { id: "tw-08", name: "Pumpkin Carving Chaos", hasColour: false },
  { id: "tw-09", name: "Fireside Glow", hasColour: false },
  { id: "tw-10", name: "Sofa Selfie Energy", hasColour: false },
  { id: "tw-11", name: "Market Day Mood", hasColour: false },
  { id: "tw-12", name: "Bedtime Brew", hasColour: false },
  { id: "tw-13", name: "Garden Gate Glamour", hasColour: false },
  { id: "tw-14", name: "The Baking Moment", hasColour: false },
  { id: "tw-15", name: "Reading Nook Rebel", hasColour: false },
  { id: "tw-16", name: "Last Light Lounge", hasColour: false },
];

const AUTUMN_PRESETS: PhotoStudioPreset[] = [
  { id: "au-01", name: "Cream Jumper Candle Table", hasColour: false },
  { id: "au-02", name: "Grey Jumper Pumpkin Hold", hasColour: false },
  { id: "au-03", name: "Cream Jumper Cosy Armchair", hasColour: false },
  { id: "au-04", name: "Brown Cable Knit Wheat Table", hasColour: false },
  { id: "au-05", name: "Cream Jumper Mantelpiece", hasColour: false },
  { id: "au-06", name: "Black Jumper Rug Pumpkins", hasColour: false },
  { id: "au-07", name: "Cream Cowl Pampas Vase", hasColour: false },
  { id: "au-08", name: "Mustard Jumper Candle Table Florals", hasColour: false },
  { id: "au-09", name: "Cream Jumper Sofa Blanket Pumpkins", hasColour: false },
  { id: "au-10", name: "Sage Chunky Jumper Window Sill", hasColour: false },
];

const CASUAL_PRESETS: PhotoStudioPreset[] = [
  { id: "ca-01", name: "Desk Lean", hasColour: false, hasOutfit: true },
  { id: "ca-02", name: "Swivel Chair Turn", hasColour: false, hasOutfit: true },
  { id: "ca-03", name: "Laptop Laugh", hasColour: false, hasOutfit: true },
  { id: "ca-04", name: "Pink Blinds Window", hasColour: false, hasOutfit: true },
  { id: "ca-05", name: "Filing Cabinet Lean", hasColour: false, hasOutfit: true },
  { id: "ca-06", name: "Coffee Break", hasColour: false, hasOutfit: true },
  { id: "ca-07", name: "Doorway Lean", hasColour: false, hasOutfit: true },
  { id: "ca-08", name: "Whiteboard Chat", hasColour: false, hasOutfit: true },
  { id: "ca-09", name: "Velvet Sofa Corner", hasColour: false, hasOutfit: true },
  { id: "ca-10", name: "Desk Edge Phone Call", hasColour: false, hasOutfit: true },
  { id: "ca-11", name: "Notebook Scribble", hasColour: false, hasOutfit: true },
  { id: "ca-12", name: "Chin Rest", hasColour: false, hasOutfit: true },
  { id: "ca-13", name: "Corridor Walk", hasColour: false, hasOutfit: true },
  { id: "ca-14", name: "Bookshelf Pull", hasColour: false, hasOutfit: true },
  { id: "ca-15", name: "Meeting Table Head", hasColour: false, hasOutfit: true },
  { id: "ca-16", name: "Standing Desk", hasColour: false, hasOutfit: true },
  { id: "ca-17", name: "Reception Counter", hasColour: false, hasOutfit: true },
  { id: "ca-18", name: "Arms Crossed Power", hasColour: false, hasOutfit: true },
  { id: "ca-19", name: "Feet Up", hasColour: false, hasOutfit: true },
  { id: "ca-20", name: "Head and Shoulders Pink Wall", hasColour: false, hasOutfit: true },
];

// All black. The value is the wording sent to the image model.
const CASUAL_OUTFITS: { label: string; value: string }[] = [
  { label: "Black t-shirt", value: "a fitted black t-shirt" },
  { label: "Black off the shoulder jumper", value: "a black off the shoulder jumper" },
  { label: "Black vest", value: "a black fitted vest top" },
  { label: "Black shirt", value: "a black button up shirt" },
  { label: "Black tailored suit", value: "a tailored black suit with a black top underneath" },
  { label: "Black roll neck jumper", value: "a soft black roll neck jumper" },
  { label: "Black hoodie", value: "a black hoodie" },
  { label: "Black long sleeve top", value: "a fitted black long sleeve top" },
  { label: "Black cardigan over vest", value: "a black cardigan over a black vest top" },
  { label: "Black blazer over t-shirt", value: "a black blazer over a black t-shirt" },
  { label: "Black denim jacket over t-shirt", value: "a black denim jacket over a black t-shirt" },
  { label: "Black leather jacket over t-shirt", value: "a black leather jacket over a black t-shirt" },
  { label: "Black wrap top", value: "a black wrap top" },
  { label: "Black knit polo", value: "a black knitted polo top" },
];

const CLASSY_CORPORATE_PRESETS: PhotoStudioPreset[] = [
  { id: "cc-01", name: "Couch Lean", hasColour: false },
  { id: "cc-02", name: "Desk Smile", hasColour: false },
  { id: "cc-03", name: "Sash Window Chair", hasColour: false },
  { id: "cc-04", name: "Black and White Chin Rest", hasColour: false },
  { id: "cc-05", name: "Boardroom Glow", hasColour: false },
  { id: "cc-06", name: "Doorway Power Stance", hasColour: false },
  { id: "cc-07", name: "Coffee at Reception", hasColour: false },
  { id: "cc-08", name: "Window Light Laptop", hasColour: false },
  { id: "cc-09", name: "Staircase Walk", hasColour: false },
  { id: "cc-10", name: "Consultation Chairs", hasColour: false },
  { id: "cc-11", name: "Black and White Desk Edge", hasColour: false },
  { id: "cc-12", name: "Golden Hour Terrace", hasColour: false },
  { id: "cc-13", name: "Leafy Print Stool", hasColour: false },
  { id: "cc-14", name: "Red Floral Boucle", hasColour: false },
  { id: "cc-15", name: "Painterly Print Lean", hasColour: false },
  { id: "cc-16", name: "Terracotta Print Laugh", hasColour: false },
  { id: "cc-17", name: "Print Blouse Full Length", hasColour: false },
  { id: "cc-18", name: "Mono White Suit", hasColour: false },
  { id: "cc-19", name: "Blush Ivory Suit", hasColour: false },
  { id: "cc-20", name: "Sage Suit Cube", hasColour: false },
  { id: "cc-21", name: "Mono Black Suit Over the Shoulder", hasColour: false },
  { id: "cc-22", name: "Navy Suit Standing Tall", hasColour: false },
  { id: "cc-23", name: "Emerald Satin Boucle", hasColour: false },
  { id: "cc-24", name: "Navy Bow Boucle", hasColour: false },
  { id: "cc-25", name: "Blush Knit Boucle", hasColour: false },
  { id: "cc-26", name: "Black Blazer Boucle", hasColour: false },
  { id: "cc-27", name: "Camel Wrap Boucle", hasColour: false },
  { id: "cc-28", name: "Polka Dot Boucle", hasColour: false },
  { id: "cc-29", name: "Cobalt Shirt Dress Boucle", hasColour: false },
  { id: "cc-30", name: "Ivory Ruffle Boucle", hasColour: false },
  { id: "cc-31", name: "Leopard Silk Boucle", hasColour: false },
  { id: "cc-32", name: "Burgundy Velvet Boucle", hasColour: false },
];

const JULY_2ND_SHOOT_PRESETS: PhotoStudioPreset[] = [
  { id: "js-01", name: "Head to Waist, Studio Neutral", hasColour: false },
  { id: "js-02", name: "Head to Waist, Window Light", hasColour: false },
  { id: "js-03", name: "Head to Waist, Concrete Wall", hasColour: false },
  { id: "js-04", name: "Head to Waist, Seated Stool", hasColour: false },
  { id: "js-05", name: "Head to Waist, Three Quarter Turn", hasColour: false },
  { id: "js-06", name: "Close Up, Direct Gaze", hasColour: false },
  { id: "js-07", name: "Close Up, Side Profile", hasColour: false },
  { id: "js-08", name: "Close Up, Candid Laugh", hasColour: false },
  { id: "js-09", name: "Close Up, Three Quarter Angle", hasColour: false },
  { id: "js-10", name: "Close Up, Golden Hour", hasColour: false },
  { id: "js-11", name: "Scrubs, Clinic Corridor", hasColour: true },
  { id: "js-12", name: "Scrubs, Reception Desk", hasColour: true },
  { id: "js-13", name: "Scrubs, Clinic Entrance", hasColour: true },
  { id: "js-14", name: "Scrubs, Seated with Tablet", hasColour: true },
  { id: "js-15", name: "Scrubs, Close Mid Shot", hasColour: true },
  { id: "js-16", name: "Lifestyle, City Street", hasColour: false },
  { id: "js-17", name: "Lifestyle, Coffee Shop", hasColour: false },
  { id: "js-18", name: "Lifestyle, Park Bench", hasColour: false },
  { id: "js-19", name: "Lifestyle, Home Kitchen", hasColour: false },
  { id: "js-20", name: "Lifestyle, Car Interior", hasColour: false },
];

const PHOTO_STUDIO_PRESETS: PhotoStudioPreset[] = [
  { id: "ps-01", name: "Clean Skin Realism Enhancer",          hasColour: false },
  { id: "ps-02", name: "Textured Skin Realism Enhancer",       hasColour: false },
  { id: "ps-03", name: "Creative Director Office",             hasColour: true  },
  { id: "ps-04", name: "Black Blazer Director Editorial",      hasColour: false },
  { id: "ps-05", name: "Bathroom Vanity Skincare",             hasColour: false },
  { id: "ps-06", name: "Kitchen Island Lifestyle",             hasColour: true  },
  { id: "ps-07", name: "Patient Reassurance Clinical",         hasColour: true  },
  { id: "ps-08", name: "Luxury Clinic Injector",               hasColour: true  },
  { id: "ps-09", name: "White Shirt Sofa Casual",              hasColour: false },
  { id: "ps-10", name: "Black and White Studio Portrait",      hasColour: false },
  { id: "ps-11", name: "Consultation Space Head and Shoulders",hasColour: true  },
  { id: "ps-12", name: "Clinic Arms Crossed Confident",        hasColour: true  },
  { id: "ps-13", name: "B&W Camera Editorial",                 hasColour: false },
  { id: "ps-14", name: "Side-Lit Vintage Texture",             hasColour: false },
  { id: "ps-15", name: "Intense Eyes Close Crop",              hasColour: true  },
  { id: "ps-fightnight", name: "Fight Night Entrance",          hasColour: false },
  { id: "ps-perspex-number", name: "Perspex Number Studio",     hasColour: false },
  { id: "ps-word-hold", name: "Word In Hand Studio",         hasColour: false },
  { id: "ps-custom", name: "Your Own Prompt",                   hasColour: false },
];

const INJECTOR_COLLECTION_PRESETS: PhotoStudioPreset[] = [
  { id: "ic-01",  name: "Scrubs — Clinic Corridor Stand",          hasColour: true  },
  { id: "ic-02",  name: "Scrubs — Consultation Desk Seated",       hasColour: true  },
  { id: "ic-03",  name: "Scrubs — Arms Crossed Treatment Room",    hasColour: true  },
  { id: "ic-04",  name: "Scrubs — Walking Clinic Hallway",         hasColour: true  },
  { id: "ic-05",  name: "Scrubs — Window Natural Light",           hasColour: true  },
  { id: "ic-06",  name: "Scrubs — Clean Head and Shoulders",       hasColour: true  },
  { id: "ic-07",  name: "Scrubs — Coffee Cup Reception",           hasColour: true  },
  { id: "ic-08",  name: "Scrubs — Wall Lean Lifestyle",            hasColour: true  },
  { id: "ic-09",  name: "Scrubs — Outdoors Building",              hasColour: true  },
  { id: "ic-10",  name: "Scrubs — Over-Shoulder Editorial",        hasColour: true  },
  { id: "ic-11",  name: "White Shirt Jeans — Casual Seated",       hasColour: false },
  { id: "ic-12",  name: "White Shirt Jeans — Plain Background",    hasColour: false },
  { id: "ic-13",  name: "White Shirt Jeans — Coffee Shop",         hasColour: false },
  { id: "ic-14",  name: "White Shirt Jeans — Golden Hour",         hasColour: false },
  { id: "ic-15",  name: "White Shirt Jeans — Arms Crossed",        hasColour: false },
  { id: "ic-16",  name: "White Shirt Jeans — Thoughtful Off-Cam",  hasColour: false },
  { id: "ic-17",  name: "White Shirt Jeans — Desk Working",        hasColour: false },
  { id: "ic-18",  name: "White Shirt Jeans — Architectural Lean",  hasColour: false },
  { id: "ic-19",  name: "White Shirt Jeans — Side Profile",        hasColour: false },
  { id: "ic-20",  name: "White Shirt Jeans — Close Crop",          hasColour: false },
  { id: "ic-21",  name: "Black Jumper Jeans — Seated Forearms",    hasColour: false },
  { id: "ic-22",  name: "Black Jumper Jeans — Studio Stand",       hasColour: false },
  { id: "ic-23",  name: "Black Jumper Jeans — Window Sidelight",   hasColour: false },
  { id: "ic-24",  name: "Black Jumper Jeans — Urban Candid",       hasColour: false },
  { id: "ic-25",  name: "Black Jumper Jeans — Arms Crossed",       hasColour: false },
  { id: "ic-26",  name: "Black Jumper Jeans — Chair Seated",       hasColour: false },
  { id: "ic-27",  name: "Black Jumper Jeans — Close Dramatic",     hasColour: false },
  { id: "ic-28",  name: "Black Jumper Jeans — B&W Side Lit",       hasColour: false },
  { id: "ic-29",  name: "Black Jumper Jeans — Wall Lean Pockets",  hasColour: false },
  { id: "ic-30",  name: "Black Jumper Jeans — Outdoors Overcast",  hasColour: false },
  { id: "ic-31",  name: "Expression — Genuine Warm Smile",         hasColour: false },
  { id: "ic-32",  name: "Expression — Contemplative Serious",      hasColour: false },
  { id: "ic-33",  name: "Expression — Soft Warm Direct",           hasColour: false },
  { id: "ic-34",  name: "Expression — Caught In Thought",          hasColour: false },
  { id: "ic-35",  name: "Expression — Composed Neutral Power",     hasColour: false },
  { id: "ic-36",  name: "Expression — Natural Laugh",              hasColour: false },
  { id: "ic-37",  name: "Expression — Introspective Film",         hasColour: false },
  { id: "ic-38",  name: "Expression — Quiet Charisma",             hasColour: false },
  { id: "ic-39",  name: "Expression — Serene Eyes Closed",         hasColour: false },
  { id: "ic-40",  name: "Expression — Bold Open Gaze",             hasColour: false },
  { id: "ic-41",  name: "With Patient — Consultation Facing",      hasColour: true  },
  { id: "ic-42",  name: "With Patient — Beside Treatment Bed",     hasColour: true  },
  { id: "ic-43",  name: "With Patient — Clipboard Review",         hasColour: true  },
  { id: "ic-44",  name: "With Patient — Tablet Explanation",       hasColour: true  },
  { id: "ic-45",  name: "With Patient — Reassuring Touch",         hasColour: true  },
  { id: "ic-46",  name: "With Patient — Shared Laugh",             hasColour: true  },
  { id: "ic-47",  name: "With Patient — Clinician to Camera",      hasColour: true  },
  { id: "ic-48",  name: "With Patient — Desk Consultation",        hasColour: true  },
  { id: "ic-49",  name: "With Patient — Corridor Walk",            hasColour: true  },
  { id: "ic-50",  name: "With Patient — Consultation Prep",        hasColour: true  },
  { id: "ic-51",  name: "Editorial — Hard Key Light B&W",          hasColour: false },
  { id: "ic-52",  name: "Editorial — Snoot Overhead B&W",          hasColour: false },
  { id: "ic-53",  name: "Editorial — Close Honest B&W",            hasColour: false },
  { id: "ic-54",  name: "Editorial — Moody Underexposed B&W",      hasColour: false },
  { id: "ic-55",  name: "Editorial — Overhead Shadow B&W",         hasColour: false },
  { id: "ic-56",  name: "Editorial — Three-Quarter Motion B&W",    hasColour: false },
  { id: "ic-57",  name: "Editorial — High-Key White B&W",          hasColour: false },
  { id: "ic-58",  name: "Editorial — Eyes and Mouth Close",        hasColour: false },
  { id: "ic-59",  name: "Editorial — Over-Shoulder Rim Light",     hasColour: false },
  { id: "ic-60",  name: "Editorial — Full Body Authority B&W",     hasColour: false },
  { id: "ic-61",  name: "Lifestyle — Morning City Walk",           hasColour: false },
  { id: "ic-62",  name: "Lifestyle — Outdoor Café Table",          hasColour: false },
  { id: "ic-63",  name: "Lifestyle — Minimalist Home Interior",    hasColour: false },
  { id: "ic-64",  name: "Lifestyle — Rooftop Golden Hour",         hasColour: false },
  { id: "ic-65",  name: "Lifestyle — Creative Studio Work",        hasColour: false },
  { id: "ic-66",  name: "Lifestyle — Glass Lobby Entrance",        hasColour: false },
  { id: "ic-67",  name: "Lifestyle — Linen Sofa Interior",         hasColour: false },
  { id: "ic-68",  name: "Lifestyle — Wellness Active",             hasColour: false },
  { id: "ic-69",  name: "Lifestyle — Bookshop Library",            hasColour: false },
  { id: "ic-70",  name: "Lifestyle — Morning Balcony Garden",      hasColour: false },
  { id: "ic-71",  name: "Power — Open Stance Direct",              hasColour: false },
  { id: "ic-72",  name: "Power — Executive Chair Seated",          hasColour: false },
  { id: "ic-73",  name: "Power — Arms Folded Forward Lean",        hasColour: false },
  { id: "ic-74",  name: "Power — Desk Document Review",            hasColour: false },
  { id: "ic-75",  name: "Power — Side-Lit Three-Quarter",          hasColour: false },
  { id: "ic-76",  name: "Power — Hands Clasped Gradient",          hasColour: false },
  { id: "ic-77",  name: "Power — Close Chin Up Confidence",        hasColour: false },
  { id: "ic-78",  name: "Power — Full Length Professional",         hasColour: false },
  { id: "ic-79",  name: "Power — Look-Back Commanding",            hasColour: false },
  { id: "ic-80",  name: "Power — Steps Forward Lean",              hasColour: false },
  { id: "ic-81",  name: "Editorial Mix — Cinematic Interior Walk", hasColour: false },
  { id: "ic-82",  name: "Editorial Mix — Half-Face Window Drama",  hasColour: false },
  { id: "ic-83",  name: "Editorial Mix — Scrubs Candid Turn",      hasColour: true  },
  { id: "ic-84",  name: "Editorial Mix — Architectural Late Light", hasColour: false },
  { id: "ic-85",  name: "Editorial Mix — Hands Frame Portrait",    hasColour: false },
  { id: "ic-86",  name: "Editorial Mix — Scrubs Window Silhouette",hasColour: true  },
  { id: "ic-87",  name: "Editorial Mix — Low Angle Dynamic",       hasColour: false },
  { id: "ic-88",  name: "Editorial Mix — Outdoor Steps Authentic", hasColour: false },
  { id: "ic-89",  name: "Editorial Mix — Collar Fragment Abstract",hasColour: false },
  { id: "ic-90",  name: "Editorial Mix — Scrubs Outdoor Full Body",hasColour: true  },
  { id: "ic-91",  name: "High-End — Luxury Hotel Lobby",           hasColour: false },
  { id: "ic-92",  name: "High-End — Gel Accent Light",             hasColour: false },
  { id: "ic-93",  name: "High-End — Candlelight Film Noir",        hasColour: false },
  { id: "ic-94",  name: "High-End — Mediterranean Terrace",        hasColour: false },
  { id: "ic-95",  name: "High-End — Marble Minimal Interior",      hasColour: false },
  { id: "ic-96",  name: "High-End — All White High Key",           hasColour: false },
  { id: "ic-97",  name: "High-End — Macro Skin Realism",           hasColour: false },
  { id: "ic-98",  name: "High-End — Chiaroscuro Beam",             hasColour: false },
  { id: "ic-99",  name: "High-End — Mirror Reflection",            hasColour: false },
  { id: "ic-100", name: "High-End — Grand Architectural",          hasColour: false },
  { id: "ic-101", name: "Art Deco - Bold Colour Suit", hasColour: true },
  { id: "ic-102", name: "Art Deco - Polka Dot Glamour", hasColour: false },
  { id: "ic-103", name: "Art Deco - Striped Tailoring", hasColour: false },
  { id: "ic-104", name: "Art Deco - Gold Sequin Gown", hasColour: false },
  { id: "ic-105", name: "Art Deco - Velvet Chair Seated", hasColour: true },
  { id: "ic-107", name: "Art Deco - Power Stance", hasColour: true },
  { id: "ic-108", name: "Art Deco - Profile Elegance", hasColour: false },
  { id: "ic-109", name: "Art Deco - Cocktail Glamour", hasColour: false },
  { id: "ic-110", name: "Art Deco - Full Length Statement", hasColour: true },
  { id: "ic-111", name: "Leopard - Clinic Corridor Stand", hasColour: false },
  { id: "ic-112", name: "Leopard - Consultation Desk Seated", hasColour: false },
  { id: "ic-113", name: "Leopard - Arms Crossed Treatment Room", hasColour: false },
  { id: "ic-114", name: "Leopard - Walking Clinic Hallway", hasColour: false },
  { id: "ic-115", name: "Leopard - Window Natural Light", hasColour: false },
  { id: "ic-116", name: "Leopard - Clean Head and Shoulders", hasColour: false },
  { id: "ic-117", name: "Leopard - Coffee Cup Reception", hasColour: false },
  { id: "ic-118", name: "Leopard - Wall Lean Lifestyle", hasColour: false },
  { id: "ic-119", name: "Leopard - Outdoors Building", hasColour: false },
  { id: "ic-120", name: "Leopard - Bold Editorial Stance", hasColour: false },
  { id: "ic-301", name: "Art Deco - Satin Gown Standing", hasColour: false },
  { id: "ic-302", name: "Art Deco - Velvet Suit Pockets", hasColour: true },
  { id: "ic-303", name: "Art Deco - Geometric Backdrop Close", hasColour: false },
  { id: "ic-304", name: "Art Deco - Gold Folding Screen", hasColour: true },
  { id: "ic-305", name: "Art Deco - Chevron Suit Seated", hasColour: false },
  { id: "ic-306", name: "Art Deco - Over the Shoulder", hasColour: false },
  { id: "ic-307", name: "Art Deco - Marble and Gold", hasColour: true },
  { id: "ic-308", name: "Art Deco - Champagne Coupe Glamour", hasColour: false },
  { id: "ic-309", name: "Art Deco - Hands on Hips Power", hasColour: true },
  { id: "ic-310", name: "Art Deco - Reclining Chaise", hasColour: false },
  { id: "ic-311", name: "Art Deco - Striped Trouser Suit", hasColour: false },
  { id: "ic-312", name: "Art Deco - Beaded Fringe Dress", hasColour: false },
  { id: "ic-313", name: "Art Deco - Mirror Reflection", hasColour: false },
  { id: "ic-314", name: "Art Deco - Satin Cape Drape", hasColour: false },
  { id: "ic-315", name: "Art Deco - Seated Leaning Forward", hasColour: true },
  { id: "ic-316", name: "Art Deco - Full Length Staircase", hasColour: false },
  { id: "ic-317", name: "Art Deco - Profile with Gold Fan", hasColour: false },
  { id: "ic-318", name: "Art Deco - Colour Block Suit", hasColour: true },
  { id: "ic-319", name: "Art Deco - Satin Gown Gold Light", hasColour: false },
  { id: "ic-320", name: "Art Deco - Three Quarter Confident", hasColour: true },
  { id: "ic-321", name: "Art Deco - Glamour Close Up", hasColour: false },
  { id: "ic-401", name: "Leopard - Reception Smile", hasColour: false },
  { id: "ic-402", name: "Leopard - Holding Tablet", hasColour: false },
  { id: "ic-403", name: "Leopard - Scrubs", hasColour: false },
  { id: "ic-404", name: "Leopard - Laughing Candid", hasColour: false },
  { id: "ic-405", name: "Leopard - Arms Folded Doorway", hasColour: false },
  { id: "ic-406", name: "Leopard - Sitting on Stool", hasColour: false },
  { id: "ic-407", name: "Leopard - Hot Pink Wall Lean", hasColour: false },
  { id: "ic-408", name: "Leopard - Clipboard Consultation", hasColour: false },
  { id: "ic-409", name: "Leopard - Hands in Pockets Hallway", hasColour: false },
  { id: "ic-410", name: "Leopard - Looking Out Window", hasColour: false },
  { id: "ic-411", name: "Leopard - Treatment Bed Standing", hasColour: false },
  { id: "ic-412", name: "Leopard - Coffee Break Lounge", hasColour: false },
  { id: "ic-413", name: "Leopard - Power Pose Hot Pink", hasColour: false },
  { id: "ic-414", name: "Leopard - Walking Toward Camera", hasColour: false },
  { id: "ic-415", name: "Leopard - Seated Desk Editorial", hasColour: false },
  { id: "ic-416", name: "Leopard - Close Up Confident", hasColour: false },
  { id: "ic-417", name: "Leopard - Pink Neon Glow", hasColour: false },
  { id: "ic-418", name: "Leopard - Outdoors Pink Florals", hasColour: false },
  { id: "ic-419", name: "Leopard - Reception Counter Lean", hasColour: false },
  { id: "ic-420", name: "Leopard - Full Length Statement", hasColour: false },
  { id: "ic-421", name: "Leopard - Pink Studio Backdrop", hasColour: false },
  { id: "ic-422", name: "Leopard - Studio Beauty Light", hasColour: false },
  { id: "ic-423", name: "Leopard - Seated Treatment Chair", hasColour: false },
  { id: "ic-424", name: "Leopard - Reception Desk Lean", hasColour: false },
  { id: "ic-425", name: "Leopard - Hot Pink Gradient Wall", hasColour: false },
  { id: "ic-426", name: "Leopard - Holding Skincare Product", hasColour: false },
  { id: "ic-427", name: "Leopard - Arms Crossed Studio", hasColour: false },
  { id: "ic-428", name: "Leopard - Soft Pink Curtain", hasColour: false },
  { id: "ic-429", name: "Leopard - Three Quarter Editorial", hasColour: false },
  { id: "ic-430", name: "Leopard - Gentle Smile Close Up", hasColour: false },
  { id: "ic-431", name: "Leopard - Hands on Hips Clinic", hasColour: false },
  { id: "ic-432", name: "Leopard - Pink Ring Light Glow", hasColour: false },
  { id: "ic-433", name: "Leopard - Beside Treatment Bed", hasColour: false },
  { id: "ic-434", name: "Leopard - Relaxed Lounge Seated", hasColour: false },
  { id: "ic-435", name: "Leopard - Confident Studio Stance", hasColour: false },
  { id: "ic-436", name: "Leopard - Pink Floral Feature Wall", hasColour: false },
  { id: "ic-437", name: "Leopard - Over Shoulder Studio", hasColour: false },
  { id: "ic-438", name: "Leopard - Clean Clinical Backdrop", hasColour: false },
  { id: "ic-439", name: "Leopard - Bold Pink Spotlight", hasColour: false },
  { id: "ic-440", name: "Leopard - Full Length Pink Studio", hasColour: false },
];

interface InjectorCollectionCategory { label: string; presetIds: string[] }

const INJECTOR_COLLECTION_CATEGORIES: InjectorCollectionCategory[] = [
  { label: "Scrubs",               presetIds: ["ic-01","ic-02","ic-03","ic-04","ic-05","ic-06","ic-07","ic-08","ic-09","ic-10"] },
  { label: "White Shirt + Jeans",  presetIds: ["ic-11","ic-12","ic-13","ic-14","ic-15","ic-16","ic-17","ic-18","ic-19","ic-20"] },
  { label: "Black Jumper + Jeans", presetIds: ["ic-21","ic-22","ic-23","ic-24","ic-25","ic-26","ic-27","ic-28","ic-29","ic-30"] },
  { label: "Expressions",          presetIds: ["ic-31","ic-32","ic-33","ic-34","ic-35","ic-36","ic-37","ic-38","ic-39","ic-40"] },
  { label: "With Patients",        presetIds: ["ic-41","ic-42","ic-43","ic-44","ic-45","ic-46","ic-47","ic-48","ic-49","ic-50"] },
  { label: "Editorial",            presetIds: ["ic-51","ic-52","ic-53","ic-54","ic-55","ic-56","ic-57","ic-58","ic-59","ic-60"] },
  { label: "Lifestyle Branding",   presetIds: ["ic-61","ic-62","ic-63","ic-64","ic-65","ic-66","ic-67","ic-68","ic-69","ic-70"] },
  { label: "Power & Authority",    presetIds: ["ic-71","ic-72","ic-73","ic-74","ic-75","ic-76","ic-77","ic-78","ic-79","ic-80"] },
  { label: "Final Editorial Mix",  presetIds: ["ic-81","ic-82","ic-83","ic-84","ic-85","ic-86","ic-87","ic-88","ic-89","ic-90"] },
  { label: "Extra High-End",       presetIds: ["ic-91","ic-92","ic-93","ic-94","ic-95","ic-96","ic-97","ic-98","ic-99","ic-100"] },
  { label: "Art Deco", presetIds: ["ic-101","ic-102","ic-103","ic-104","ic-105","ic-107","ic-108","ic-109","ic-110","ic-301","ic-302","ic-303","ic-304","ic-305","ic-306","ic-307","ic-308","ic-309","ic-310","ic-311","ic-312","ic-313","ic-314","ic-315","ic-316","ic-317","ic-318","ic-319","ic-320","ic-321"] },
  { label: "Leopard",  presetIds: ["ic-111","ic-112","ic-113","ic-114","ic-115","ic-116","ic-117","ic-118","ic-119","ic-120","ic-401","ic-402","ic-403","ic-404","ic-405","ic-406","ic-407","ic-408","ic-409","ic-410","ic-411","ic-412","ic-413","ic-414","ic-415","ic-416","ic-417","ic-418","ic-419","ic-420","ic-421","ic-422","ic-423","ic-424","ic-425","ic-426","ic-427","ic-428","ic-429","ic-430","ic-431","ic-432","ic-433","ic-434","ic-435","ic-436","ic-437","ic-438","ic-439","ic-440"] },
];

const MEN_STUDIO_PRESETS: PhotoStudioPreset[] = [
  { id: "ms-01", name: "Luxury Medical Executive Portrait", hasColour: false },
  { id: "ms-02", name: "Forbes-Style Healthcare Leader",    hasColour: false },
  { id: "ms-03", name: "GQ Healthcare Innovator Portrait", hasColour: false },
  { id: "ms-04", name: "Modern Medical Icon",              hasColour: false },
  { id: "ms-05", name: "Healthcare Visionary Cover Shoot", hasColour: false },
  { id: "ms-06", name: "Minimalist Luxury Portrait",       hasColour: false },
  { id: "ms-07", name: "Contemporary Healthcare Authority",hasColour: false },
  { id: "ms-08", name: "Prestige Medical Campaign",        hasColour: false },
  { id: "ms-09", name: "Black & White Editorial Doctor Portrait", hasColour: false },
  { id: "ms-10", name: "International Medical Thought Leader",    hasColour: false },
  // David Bailey Editorial — Black & White
  { id: "db-01", name: "Studio Portrait — White Infinity",       hasColour: false },
  { id: "db-02", name: "Soho Street Editorial Lifestyle",         hasColour: false },
  { id: "db-03", name: "Bare Studio Wall Portrait",               hasColour: false },
  { id: "db-04", name: "Studio Chair Editorial",                  hasColour: false },
  { id: "db-05", name: "Window Light Apartment Portrait",         hasColour: false },
  { id: "db-06", name: "White Cyclorama Fashion Editorial",       hasColour: false },
  { id: "db-07", name: "Cafe Lifestyle Editorial",                hasColour: false },
  { id: "db-08", name: "Bailey Fashion Archive Portrait",         hasColour: false },
  { id: "db-09", name: "Industrial Loft Lifestyle Portrait",      hasColour: false },
  { id: "db-10", name: "Iconic Close-Up Portrait",                hasColour: false },
  // Clinical Scrubs
  { id: "cs-01", name: "Scrubs — Corridor Confidence Walk",    hasColour: true },
  { id: "cs-02", name: "Scrubs — Consultation Desk Authority", hasColour: true },
  { id: "cs-03", name: "Scrubs — Arms Crossed Clinical",       hasColour: true },
  { id: "cs-04", name: "Scrubs — Window Lean Natural Light",   hasColour: true },
  { id: "cs-05", name: "Scrubs — Reception Stand Lifestyle",   hasColour: true },
  { id: "cs-06", name: "Scrubs — Head and Shoulders Clean",    hasColour: true },
  { id: "cs-07", name: "Scrubs — Coffee Cup Casual Clinical",  hasColour: true },
  { id: "cs-08", name: "Scrubs — Outdoor Clinic Entrance",     hasColour: true },
  { id: "cs-09", name: "Scrubs — Stethoscope Detail Portrait", hasColour: true },
  { id: "cs-10", name: "Scrubs — Treatment Room Seated",       hasColour: true },
];

const MEN_COLOUR_IDS  = ["ms-01","ms-02","ms-03","ms-04","ms-05","ms-06","ms-07","ms-08","ms-09","ms-10"];
const MEN_BAILEY_IDS  = ["db-01","db-02","db-03","db-04","db-05","db-06","db-07","db-08","db-09","db-10"];
const MEN_SCRUBS_IDS  = ["cs-01","cs-02","cs-03","cs-04","cs-05","cs-06","cs-07","cs-08","cs-09","cs-10"];



// MIX folder: four sets of four. The seasonal set uses the month and style picked on the tab.
const MIX_GROUPS: { label: string; note: string; presets: PhotoStudioPreset[] }[] = [
  {
    label: "Clinical",
    note: "Always black scrubs, clinical background.",
    presets: [
      { id: "mx-01", name: "Clinical Standing Wide", hasColour: false },
      { id: "mx-02", name: "Clinical Seated Stool", hasColour: false },
      { id: "mx-03", name: "Clinical Corridor Walk", hasColour: false },
      { id: "mx-04", name: "Clinical Close Crop", hasColour: false },
    ],
  },
  {
    label: "Jeans and luxury shirt",
    note: "Dark blue jeans and a luxury silk shirt.",
    presets: [
      { id: "mx-05", name: "Jeans and Silk Shirt Standing", hasColour: false },
      { id: "mx-06", name: "Jeans and Silk Shirt Armchair", hasColour: false },
      { id: "mx-07", name: "Jeans and Silk Shirt Desk Lean", hasColour: false },
      { id: "mx-08", name: "Jeans and Silk Shirt Close Crop", hasColour: false },
    ],
  },
  {
    label: "Seasonal",
    note: "Pick a month and a style. The scene and outfit follow the season.",
    presets: [
      { id: "mx-09", name: "Seasonal Wide Scene", hasColour: false },
      { id: "mx-10", name: "Seasonal Waist Up", hasColour: false },
      { id: "mx-11", name: "Seasonal Candid Side Angle", hasColour: false },
      { id: "mx-12", name: "Seasonal Close Crop", hasColour: false },
    ],
  },
  {
    label: "Black jumper, black jeans",
    note: "Luxury black cashmere jumper and black jeans.",
    presets: [
      { id: "mx-13", name: "Black Jumper Standing", hasColour: false },
      { id: "mx-14", name: "Black Jumper Sofa", hasColour: false },
      { id: "mx-15", name: "Black Jumper Walking", hasColour: false },
      { id: "mx-16", name: "Black Jumper Close Crop", hasColour: false },
    ],
  },
];
const MIX_PRESETS: PhotoStudioPreset[] = MIX_GROUPS.flatMap((g) => g.presets);
const MIX_SEASONAL_IDS = ["mx-09", "mx-10", "mx-11", "mx-12"];
const MIX_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MIX_STYLES: { value: string; label: string }[] = [
  { value: "luxe", label: "Luxe" },
  { value: "everyday", label: "Everyday" },
  { value: "coffee shop", label: "Coffee shop" },
  { value: "desk typing", label: "Desk typing" },
  { value: "speaking to a patient", label: "Speaking to a patient (a woman aged 50)" },
];

const TEXTBLAZE_PRESETS: (PhotoStudioPreset & { group: string; defaultColour?: string })[] = [
  { id: "tb-01", name: "Xmas Jumper", hasColour: false, group: "LUXURY XMAS" },
  { id: "tb-02", name: "Pine Branches Portrait", hasColour: false, group: "LUXURY XMAS", defaultColour: "green" },
  { id: "tb-03", name: "Faux-Fur Hood Close-Up", hasColour: false, group: "LUXURY XMAS", defaultColour: "silver" },
  { id: "tb-04", name: "Autumn Vintage Glamour", hasColour: false, group: "LUXURY XMAS", defaultColour: "burgundy" },
  { id: "tb-05", name: "Cabin And Truck Scene", hasColour: false, group: "LUXURY XMAS", defaultColour: "red" },
  { id: "tb-06", name: "Y2K Autumn Portrait", hasColour: false, group: "LUXURY XMAS", defaultColour: "beige" },
  { id: "tb-07", name: "Gothic Staircase Christmas", hasColour: false, group: "LUXURY XMAS", defaultColour: "black" },
  { id: "tb-08", name: "Chunky Sweater Winter Portrait", hasColour: false, group: "LUXURY XMAS", defaultColour: "cream" },
  { id: "tb-09", name: "Mrs Claus Portrait", hasColour: false, group: "LUXURY XMAS", defaultColour: "red" },
  { id: "tb-10", name: "Pastel Antlers Portrait", hasColour: false, group: "LUXURY XMAS", defaultColour: "pastel pink" },
  { id: "tb-11", name: "Festive AF Portrait", hasColour: false, group: "LUXURY XMAS", defaultColour: "pink" },
  { id: "tb-12", name: "Glass Sphere Ornament Scene", hasColour: false, group: "LUXURY XMAS", defaultColour: "red" },
  { id: "tb-13", name: "Fireplace And Tree Portrait", hasColour: false, group: "LUXURY XMAS", defaultColour: "red" },
  { id: "tb-14", name: "Black Satin Jumpsuit Portrait", hasColour: false, group: "LUXURY XMAS", defaultColour: "black" },
  { id: "tb-15", name: "Book And Soft Light Portrait", hasColour: false, group: "LUXURY XMAS", defaultColour: "monochrome" },
  { id: "tb-16", name: "Xmas Stairs", hasColour: false, group: "LUXURY XMAS" },
  { id: "tb-17", name: "Dreamy Moon Pyjamas Scene", hasColour: false, group: "CLIENT SHOTS", defaultColour: "pink" },
  { id: "tb-18", name: "Microneedling Book Close-Up", hasColour: false, group: "CLIENT SHOTS", defaultColour: "beige" },
  { id: "tb-19", name: "Festive Cozy Jumper Scene", hasColour: false, group: "CLIENT SHOTS", defaultColour: "lilac" },
  { id: "tb-20", name: "Candy Cane Dream Room", hasColour: false, group: "CLIENT SHOTS", defaultColour: "blue" },
  { id: "tb-21", name: "Lilac Marble Foyer", hasColour: false, group: "CLIENT SHOTS", defaultColour: "lilac" },
  { id: "tb-22", name: "Baby Blue Christmas Staircase", hasColour: false, group: "CLIENT SHOTS", defaultColour: "baby blue" },
  { id: "tb-23", name: "High-Fashion Business Portrait", hasColour: false, group: "CLIENT SHOTS", defaultColour: "black" },
  { id: "tb-24", name: "Velvet Couch Magazine Moment", hasColour: false, group: "CLIENT SHOTS", defaultColour: "white" },
  { id: "tb-25", name: "Studio Sweater Portrait", hasColour: false, group: "CLIENT SHOTS", defaultColour: "brown" },
  { id: "tb-26", name: "Red Couch Editorial Scene", hasColour: false, group: "CLIENT SHOTS", defaultColour: "red" },
  { id: "tb-27", name: "Cinematic Glam Portrait", hasColour: false, group: "CLIENT SHOTS", defaultColour: "neutral" },
  { id: "tb-28", name: "Lifestyle Desk Moment", hasColour: false, group: "CLIENT SHOTS", defaultColour: "cream" },
  { id: "tb-29", name: "Black Background Power Portrait", hasColour: false, group: "DAVID BAILEY-ESQUE" },
  { id: "tb-30", name: "Grey Backdrop Studio Stare", hasColour: false, group: "DAVID BAILEY-ESQUE" },
  { id: "tb-31", name: "Half Length Rembrandt", hasColour: false, group: "DAVID BAILEY-ESQUE" },
  { id: "tb-32", name: "High-Contrast Flash Laugh", hasColour: false, group: "DAVID BAILEY-ESQUE" },
  { id: "tb-33", name: "Chiaroscuro Confidence", hasColour: false, group: "DAVID BAILEY-ESQUE" },
  { id: "tb-34", name: "Tailored Authority Pose", hasColour: false, group: "DAVID BAILEY-ESQUE" },
  { id: "tb-35", name: "Side-Lit Vintage Texture", hasColour: false, group: "DAVID BAILEY-ESQUE" },
  { id: "tb-36", name: "Intense Eyes Close Crop", hasColour: false, group: "DAVID BAILEY-ESQUE" },
  { id: "tb-37", name: "Intense Eyes Close Crop In Scrubs", hasColour: false, group: "DAVID BAILEY-ESQUE" },
  { id: "tb-38", name: "Smirk Shallow Depth", hasColour: false, group: "DAVID BAILEY-ESQUE" },
  { id: "tb-39", name: "Autumn Fence Y2K", hasColour: false, group: "LIFESTYLE" },
  { id: "tb-40", name: "Seated Satin Jumpsuit Portrait", hasColour: false, group: "LIFESTYLE" },
  { id: "tb-41", name: "On Front Reading", hasColour: false, group: "LIFESTYLE" },
  { id: "tb-42", name: "Winking Selfie Close Up", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-43", name: "Black And White Half Body Studio Portrait", hasColour: false, group: "AI PHOTOSHOOTS", defaultColour: "pink" },
  { id: "tb-44", name: "Colour Pop Profile", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-45", name: "Clinic Consultation", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-46", name: "Saying Goodbye At Reception", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-47", name: "Lip Filler Side Profile", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-48", name: "Skin Scanner", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-49", name: "Jaw Assessment", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-50", name: "Clinic Consult In Black Scrubs", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-51", name: "Preparing The Treatment Bed", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-52", name: "Client Mirror Reveal", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-53", name: "Stood In Clinic", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-54", name: "Why I Became", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-55", name: "Luxury Apartment Selfie", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-56", name: "Hand Hearts", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-57", name: "Extreme Close Up", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-58", name: "Black And White Close Up", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-59", name: "Black And White Portrait", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-60", name: "Editorial Stool", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-61", name: "Magazine Cover Energy", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-62", name: "Stroll Towards Camera", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-63", name: "Portrait Colour Halo", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-64", name: "Sage Scrubs Medic Portrait", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-65", name: "Triumph Power Stance", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-66", name: "Injector Close Up", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-67", name: "Injector In Motion", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-68", name: "Editorial Business", hasColour: false, group: "AI PHOTOSHOOTS" },
  { id: "tb-69", name: "Mid-Procedure Precision Shot", hasColour: false, group: "AI PHOTOSHOOTS", defaultColour: "black" },
  { id: "tb-70", name: "Consultation With Female Patient 40 Plus", hasColour: false, group: "CLINICAL JAN" },
  { id: "tb-71", name: "Consultation With Male Patient 40 Plus", hasColour: false, group: "CLINICAL JAN" },
  { id: "tb-72", name: "Explaining The Treatment Plan", hasColour: false, group: "CLINICAL JAN" },
  { id: "tb-73", name: "Reviewing The Facial Assessment", hasColour: false, group: "CLINICAL JAN" },
  { id: "tb-74", name: "Female Patient Pre-Treatment", hasColour: false, group: "CLINICAL JAN" },
  { id: "tb-75", name: "Male Patient Pre-Treatment", hasColour: false, group: "CLINICAL JAN" },
];
const DECNEW_PRESETS: (PhotoStudioPreset & { defaultColour?: string })[] = [
  { id: "dc-01", name: "Winter Editorial Portrait", hasColour: false, defaultColour: "navy blue" },
  { id: "dc-02", name: "Golden Hour Glow Portrait", hasColour: false, defaultColour: "navy blue" },
  { id: "dc-03", name: "Monochrome Power Shot", hasColour: false },
  { id: "dc-04", name: "Icy Toned Winter Portrait", hasColour: false, defaultColour: "navy blue" },
  { id: "dc-05", name: "Skincare Technique Close-Up", hasColour: false, defaultColour: "navy blue" },
  { id: "dc-06", name: "Polaroid Knit Jumper Moment", hasColour: false, defaultColour: "navy blue" },
  { id: "dc-07", name: "Old-School Magazine Beauty Shot", hasColour: false, defaultColour: "navy blue" },
  { id: "dc-08", name: "Tree Glow Portrait", hasColour: false, defaultColour: "navy blue" },
  { id: "dc-09", name: "Snowfall Motion Portrait", hasColour: false, defaultColour: "navy blue" },
  { id: "dc-11", name: "Candlelit Red Lip Shot", hasColour: false, defaultColour: "navy blue" },
  ...TEXTBLAZE_PRESETS.filter((p) => p.group === "CLIENT SHOTS").map((p, i) => ({ id: `dc-${21 + i}`, name: p.name, hasColour: false, defaultColour: p.defaultColour })),
];

const HOMEOFFICE_PRESETS: PhotoStudioPreset[] = [
  { id: "ho-01", name: "Pink Typewriter", hasColour: false },
  { id: "ho-02", name: "Pink Roller Boots", hasColour: false },
  { id: "ho-03", name: "Pink Disco Ball", hasColour: false },
  { id: "ho-04", name: "Pink Rotary Phone", hasColour: false },
  { id: "ho-05", name: "Pink Record Player", hasColour: false },
  { id: "ho-06", name: "Pink Boombox", hasColour: false },
  { id: "ho-07", name: "Pink Polaroid", hasColour: false },
  { id: "ho-08", name: "Pink Retro TV", hasColour: false },
  { id: "ho-09", name: "Pink Lava Lamp", hasColour: false },
  { id: "ho-10", name: "Pink Rolodex", hasColour: false },
];

const SELFIES_PRESETS: PhotoStudioPreset[] = [
  { id: "sf-01", name: "Clinic Scrubs Mirror", hasColour: false },
  { id: "sf-02", name: "Bathroom Mirror Glow", hasColour: false },
  { id: "sf-03", name: "Full Length Outfit Check", hasColour: false },
  { id: "sf-04", name: "Dressing Room Mirror", hasColour: false },
  { id: "sf-05", name: "Hallway Mirror Dash", hasColour: false },
  { id: "sf-06", name: "Lift Mirror Selfie", hasColour: false },
  { id: "sf-07", name: "Gym Mirror Selfie", hasColour: false },
  { id: "sf-08", name: "Coat and Scarf Selfie", hasColour: false },
  { id: "sf-09", name: "Getting Ready Selfie", hasColour: false },
  { id: "sf-10", name: "Clinic Mirror Behind Desk", hasColour: false },
  { id: "sf-11", name: "Evening Out Mirror", hasColour: false },
  { id: "sf-12", name: "Casual Sunday Mirror", hasColour: false },
];

const DSLR_PRESETS: PhotoStudioPreset[] = [
  { id: "dl-01", name: "Medium Format Close Up, Eyes", hasColour: false },
  { id: "dl-02", name: "Medium Format Close Up, Three Quarter", hasColour: false },
  { id: "dl-03", name: "Medium Format Head and Shoulders", hasColour: false },
  { id: "dl-04", name: "Medium Format Looking Away", hasColour: false },
  { id: "dl-05", name: "Medium Format Half Smile", hasColour: false },
  { id: "dl-06", name: "Medium Format Waist Up", hasColour: false },
  { id: "dl-07", name: "Large Format Portrait", hasColour: false },
  { id: "dl-08", name: "Large Format Full Presence", hasColour: false },
  { id: "dl-09", name: "35mm Candid Close", hasColour: false },
  { id: "dl-10", name: "35mm Wide In The Room", hasColour: false },
];

const SUITS_YOU_SIR_PRESETS: PhotoStudioPreset[] = [
  { id: "sys-01", name: "Hot Pink Double Breasted, Power Stance", hasColour: false },
  { id: "sys-02", name: "Emerald Velvet, Hands In Pockets", hasColour: false },
  { id: "sys-03", name: "Cobalt Blue, Hands On Hips", hasColour: false },
  { id: "sys-04", name: "Tangerine, Leaning Forward Seated", hasColour: false },
  { id: "sys-05", name: "Royal Purple Chevron, Holding A Tablet", hasColour: false },
  { id: "sys-06", name: "Scarlet Red, Arms Folded", hasColour: false },
  { id: "sys-07", name: "Turquoise Striped, Walking To Camera", hasColour: false },
  { id: "sys-08", name: "Sunshine Yellow Colour Block, Holding A Portfolio", hasColour: false },
  { id: "sys-09", name: "Raspberry, Leaning On A Plinth", hasColour: false },
  { id: "sys-10", name: "Teal, Signing At A Desk", hasColour: false },
];

const SMTH_PRESETS: PhotoStudioPreset[] = [
  { id: "smth-01", name: "Sat On Chrome Stool Texting", hasColour: false },
  { id: "smth-02", name: "Stood Arms Folded, Retro Armchair", hasColour: false },
  { id: "smth-03", name: "Holding Double Neck 12 String Guitar", hasColour: false },
  { id: "smth-04", name: "Plain Turquoise Arms Folded", hasColour: false },
  { id: "smth-05", name: "Looking Over Shoulder", hasColour: false },
  { id: "smth-06", name: "Walnut Desk Writing, Books", hasColour: false },
  { id: "smth-07", name: "Walnut Desk Typing On MacBook", hasColour: false },
  { id: "smth-08", name: "Quirky Portrait, Pencil Skirt On A Stepladder", hasColour: false },
  { id: "smth-09", name: "Quirky Portrait, Chair Backwards", hasColour: false },
  { id: "smth-10", name: "Quirky Portrait, Retro Telephone", hasColour: false },
  { id: "smth-11", name: "Quirky Portrait, Papers Flying", hasColour: false },
  { id: "smth-12", name: "Quirky Portrait, Leaning On A Giant Pen", hasColour: false },
];

const JILL_PRESETS: PhotoStudioPreset[] = [
  { id: "jill-01", name: "Typing At Desk, Bright Workspace, Smart", hasColour: false },
  { id: "jill-02", name: "Typing At Desk, Bright Workspace, Professional", hasColour: false },
  { id: "jill-03", name: "Typing At Desk, Bright Workspace, Casual", hasColour: false },
  { id: "jill-04", name: "Talking To A Client, Smart", hasColour: false },
  { id: "jill-05", name: "Talking To A Client, Professional", hasColour: false },
  { id: "jill-06", name: "Talking To A Client, Casual", hasColour: false },
  { id: "jill-07", name: "Party Hat And Champagne, Smart", hasColour: false },
  { id: "jill-08", name: "Party Hat And Champagne, Professional", hasColour: false },
  { id: "jill-09", name: "Party Hat And Champagne, Casual", hasColour: false },
  { id: "jill-10", name: "Thank You For 2026, Smart", hasColour: false },
  { id: "jill-11", name: "Thank You For 2026, Professional", hasColour: false },
  { id: "jill-12", name: "Thank You For 2026, Casual", hasColour: false },
  { id: "jill-13", name: "Interviewing A Candidate, Smart", hasColour: false },
  { id: "jill-14", name: "Interviewing A Candidate, Professional", hasColour: false },
  { id: "jill-15", name: "Interviewing A Candidate, Casual", hasColour: false },
];

const STYLISHBW_PRESETS: PhotoStudioPreset[] = [
  { id: "sbw-01", name: "Waistcoat, Typing, Psychology Bookcase", hasColour: false },
  { id: "sbw-02", name: "Black Dress, Texting, Coffee Shop", hasColour: false },
  { id: "sbw-03", name: "Black Suit, Speech Bubble, Studio", hasColour: false },
  { id: "sbw-04", name: "Navy Pinstripe, Typing, Bookcase", hasColour: false },
  { id: "sbw-05", name: "Silk Blouse, Texting, Studio", hasColour: false },
  { id: "sbw-06", name: "Waistcoat, Speech Bubble, Coffee Shop", hasColour: false },
  { id: "sbw-07", name: "Black Dress, Typing, Studio", hasColour: false },
  { id: "sbw-08", name: "Navy Pinstripe, Speech Bubble, Bookcase", hasColour: false },
  { id: "sbw-09", name: "White Shirt, Texting, Bookcase", hasColour: false },
  { id: "sbw-10", name: "Black Suit, Typing, Coffee Shop", hasColour: false },
  { id: "sbw-11", name: "Silk Blouse, Speech Bubble, Studio", hasColour: false },
  { id: "sbw-12", name: "Waistcoat, Texting, Studio", hasColour: false },
  { id: "sbw-13", name: "Navy Pinstripe, Texting, Coffee Shop", hasColour: false },
  { id: "sbw-14", name: "Black Dress, Arms Folded, Bookcase", hasColour: false },
  { id: "sbw-15", name: "White Shirt, Typing, Coffee Shop", hasColour: false },
  { id: "sbw-16", name: "Black Suit, Texting, Bookcase Close Up", hasColour: false },
  { id: "sbw-17", name: "Navy Pinstripe, Red Wine, Bookcase", hasColour: false },
  { id: "sbw-18", name: "Black Dress, Red Wine, Coffee Shop", hasColour: false },
  { id: "sbw-19", name: "Silk Blouse, Red Wine, Studio", hasColour: false },
  { id: "sbw-20", name: "Waistcoat, Red Wine, Bookcase", hasColour: false },
  { id: "sbw-21", name: "Black Suit, Yorkshire Tea, Coffee Shop", hasColour: false },
  { id: "sbw-22", name: "White Shirt, Yorkshire Tea, Studio", hasColour: false },
  { id: "sbw-23", name: "Navy Pinstripe, Yorkshire Tea, Bookcase", hasColour: false },
  { id: "sbw-24", name: "Black Dress, Yorkshire Tea, Bookcase", hasColour: false },
  { id: "sbw-25", name: "Black Suit, Arms Folded, Studio", hasColour: false },
  { id: "sbw-26", name: "Navy Pinstripe, Arms Folded, Studio", hasColour: false },
  { id: "sbw-27", name: "Waistcoat, Arms Folded, Bookcase", hasColour: false },
  { id: "sbw-28", name: "Silk Blouse, Arms Folded, Coffee Shop", hasColour: false },
];

const STOIC_PRESETS: PhotoStudioPreset[] = [
  { id: "sto-01", name: "Reading The Stoics, Marcus Aurelius Bust", hasColour: false },
  { id: "sto-02", name: "Carl Jung Full Bleed Backdrop", hasColour: false },
];

const VV_SHOOT_PRESETS: PhotoStudioPreset[] = [
  { id: "vv-01", name: "Sat On Bass Drum Texting", hasColour: false },
  { id: "vv-02", name: "Stood In Front Of Drum Kit, Arms Folded", hasColour: false },
  { id: "vv-03", name: "Holding Double Neck 12 String Guitar", hasColour: false },
  { id: "vv-04", name: "Plain White Arms Folded", hasColour: false },
  { id: "vv-05", name: "Looking Over Shoulder", hasColour: false },
  { id: "vv-06", name: "Black Desk Writing, Books", hasColour: false },
  { id: "vv-07", name: "Black Desk Typing On MacBook", hasColour: false },
  { id: "vv-08", name: "Quirky Portrait, Pencil Skirt On A Stepladder", hasColour: false },
  { id: "vv-09", name: "Quirky Portrait, Chair Backwards", hasColour: false },
  { id: "vv-10", name: "Quirky Portrait, Black Dress Telephone", hasColour: false },
  { id: "vv-11", name: "Quirky Portrait, Papers Flying", hasColour: false },
  { id: "vv-12", name: "Quirky Portrait, Leaning On A Giant Pen", hasColour: false },
];

const TEXTBLAZE_GROUPS = ["LUXURY XMAS", "CLIENT SHOTS", "DAVID BAILEY-ESQUE", "LIFESTYLE", "AI PHOTOSHOOTS", "CLINICAL JAN"];

const OSJ_PRESETS: PhotoStudioPreset[] = [
  { id: "osj-01", name: "Black Sofa, Reading 1", hasColour: false },
  { id: "osj-02", name: "Black Sofa, Reading 2", hasColour: false },
  { id: "osj-03", name: "Black Sofa, Reading 3", hasColour: false },
  { id: "osj-04", name: "White Sofa, Reading 1", hasColour: false },
  { id: "osj-05", name: "White Sofa, Reading 2", hasColour: false },
  { id: "osj-06", name: "White Sofa, Reading 3", hasColour: false },
  { id: "osj-07", name: "Black Sofa, Typing 1", hasColour: false },
  { id: "osj-08", name: "Black Sofa, Typing 2", hasColour: false },
  { id: "osj-09", name: "Black Sofa, Typing 3", hasColour: false },
  { id: "osj-10", name: "White Sofa, Typing 1", hasColour: false },
  { id: "osj-11", name: "White Sofa, Typing 2", hasColour: false },
  { id: "osj-12", name: "White Sofa, Typing 3", hasColour: false },
  { id: "osj-13", name: "Black Sofa, Zoom Call 1", hasColour: false },
  { id: "osj-14", name: "Black Sofa, Zoom Call 2", hasColour: false },
  { id: "osj-15", name: "Black Sofa, Zoom Call 3", hasColour: false },
  { id: "osj-16", name: "White Sofa, Zoom Call 1", hasColour: false },
  { id: "osj-17", name: "White Sofa, Zoom Call 2", hasColour: false },
  { id: "osj-18", name: "Black Sofa, Tech Magazine 1", hasColour: false },
  { id: "osj-19", name: "Black Sofa, Tech Magazine 2", hasColour: false },
  { id: "osj-20", name: "White Sofa, Tech Magazine 1", hasColour: false },
  { id: "osj-21", name: "White Sofa, Tech Magazine 2", hasColour: false },
  { id: "osj-22", name: "White Sofa, Tech Magazine 3", hasColour: false },
  { id: "osj-23", name: "Making Tea In The Kitchen 1", hasColour: false },
  { id: "osj-24", name: "Making Tea In The Kitchen 2", hasColour: false },
  { id: "osj-25", name: "Making Tea In The Kitchen 3", hasColour: false },
  { id: "osj-26", name: "Sofa, Mug Of Tea", hasColour: false },
  { id: "osj-27", name: "Walking The Dog With Husband, Path 1", hasColour: false },
  { id: "osj-28", name: "Walking The Dog With Husband, Path 2", hasColour: false },
  { id: "osj-29", name: "Walking The Dog With Husband, Meadow 1", hasColour: false },
  { id: "osj-30", name: "Walking The Dog With Husband, Meadow 2", hasColour: false },
];

const BIZ_PRESETS: PhotoStudioPreset[] = [
  { id: "biz-01", name: "Glass Boardroom Skyline 1", hasColour: false },
  { id: "biz-02", name: "Glass Boardroom Skyline 2", hasColour: false },
  { id: "biz-03", name: "Open Plan Office 1", hasColour: false },
  { id: "biz-04", name: "Open Plan Office 2", hasColour: false },
  { id: "biz-05", name: "Corner Office", hasColour: false },
  { id: "biz-06", name: "Law Library", hasColour: false },
  { id: "biz-07", name: "Hotel Lobby Lounge", hasColour: false },
  { id: "biz-08", name: "Glass Atrium Stairs", hasColour: false },
  { id: "biz-09", name: "Rooftop Terrace", hasColour: false },
  { id: "biz-10", name: "Networking Conference", hasColour: false },
  { id: "biz-11", name: "Private Members Club", hasColour: false },
  { id: "biz-12", name: "Modern Meeting Pod 1", hasColour: false },
  { id: "biz-13", name: "Modern Meeting Pod 2", hasColour: false },
  { id: "biz-14", name: "Bank Reception", hasColour: false },
  { id: "biz-15", name: "Co-working Loft", hasColour: false },
];

const ADHD_PRESETS: PhotoStudioPreset[] = [
  { id: "adhd-01", name: "Neon Pink Brain", hasColour: false },
  { id: "adhd-02", name: "Sparks And Doodles", hasColour: false },
  { id: "adhd-03", name: "Paper Cut Brain", hasColour: false },
  { id: "adhd-04", name: "Superpower Brain", hasColour: false },
  { id: "adhd-05", name: "Busy Desk Brain", hasColour: false },
];

const ALL_PRESETS = [...NEW_PORTRAITS_PRESETS, ...JULY_2ND_SHOOT_PRESETS, ...CLASSY_CORPORATE_PRESETS, ...WINTER_WOOLIES_PRESETS, ...TWEAKED_PRESETS, ...AUTUMN_PRESETS, ...HALLOWEEN_PRESETS, ...NEW_XMAS_PRESETS, ...REALISTIC_XMAS_PRESETS, ...TWEAKED_XMAS_PRESETS, ...TIMELESS_XMAS_PRESETS, ...HAPPYFACE_XMAS_PRESETS, ...TEVIOT_XMAS_PRESETS, ...RYDERWEB_PRESETS, ...TEXTBLAZE_PRESETS, ...DECNEW_PRESETS, ...HOMEOFFICE_PRESETS, ...SELFIES_PRESETS, ...DSLR_PRESETS, ...VV_SHOOT_PRESETS, ...STYLISHBW_PRESETS, ...JILL_PRESETS, ...SUITS_YOU_SIR_PRESETS, ...SMTH_PRESETS, ...STOIC_PRESETS, ...OSJ_PRESETS, ...BIZ_PRESETS, ...ADHD_PRESETS, ...XMAS_PRESETS, ...XMAS_COUPLES_PRESETS, ...CASUAL_PRESETS, ...MIX_PRESETS, ...DINLEYS_PRESETS, ...SAME_ROOM_PRESETS, ...BAILEY_PRESETS, ...ACADEMY_PRESETS, ...ROCK_GRANNY_PRESETS, ...ROCK_GRANNY_COLOUR_PRESETS, ...PHOTO_STUDIO_PRESETS, ...INJECTOR_COLLECTION_PRESETS, ...MEN_STUDIO_PRESETS];
const findPreset = (id: string) => ALL_PRESETS.find((p) => p.id === id);

const ASPECT_OPTIONS: { value: AspectRatio; label: string }[] = [
  { value: "3:4",  label: "3:4 — Portrait" },
  { value: "1:1",  label: "1:1 — Square"   },
  { value: "9:16", label: "9:16 — Story"   },
];

export default function AiPortraitStudio() {
  // ── Upload state ───────────────────────────────────────────────────────────
  const [sourcePhoto, setSourcePhoto]       = useState<AiSourcePhoto | null>(null);
  const [noPhotoPrompt, setNoPhotoPrompt]         = useState("");
  const [noPhotoAspect, setNoPhotoAspect]         = useState<"1:1" | "3:4" | "9:16">("3:4");
  const [noPhotoGenerating, setNoPhotoGenerating] = useState(false);
  const [noPhotoResult, setNoPhotoResult]         = useState<CardState | null>(null);
  const [noPhotoSaving, setNoPhotoSaving]         = useState(false);
  const [customPrompts, setCustomPrompts]         = useState<{ id: number; name: string; promptText: string }[]>([]);
  const [savePromptName, setSavePromptName]       = useState("");
  const [savingPrompt, setSavingPrompt]           = useState(false);
  const { presets } = usePresets();
  const [uploading, setUploading]           = useState(false);
  const [photoPreview, setPhotoPreview]     = useState<string | null>(null);
  const [clientName, setClientName]         = useState("");
  const [isDragging, setIsDragging]         = useState(false);
  const fileInputRef                        = useRef<HTMLInputElement>(null);
  const [roomPhotoUrl, setRoomPhotoUrl]     = useState<string | null>(null);
  const [roomPreview, setRoomPreview]     = useState<string | null>(null);
  const [roomUploading, setRoomUploading] = useState(false);
  const roomInputRef                        = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput]             = useState("");
  const [urlLoading, setUrlLoading]         = useState(false);
  const [showUrlInput, setShowUrlInput]     = useState(false);

  // ── Preset selection ───────────────────────────────────────────────────────
  const [selectedPresets, setSelectedPresets] = useState<Set<string>>(new Set());
  const [presetColours, setPresetColours]     = useState<Record<string, string>>({});
  const [casualOutfit, setCasualOutfit]       = useState(CASUAL_OUTFITS[0].value);
  const [presetOutfits, setPresetOutfits]     = useState<Record<string, string>>({});
  const [presetScrubColours, setPresetScrubColours] = useState<Record<string, string>>({});
  const [bulkBackdropColour, setBulkBackdropColour] = useState("");
  const [bulkScrubColour, setBulkScrubColour] = useState("");
      const [presetNames, setPresetNames]         = useState<Record<string, string>>({});
      const [presetHairColours, setPresetHairColours] = useState<Record<string, string>>({});
  const [aspectRatio, setAspectRatio]         = useState<AspectRatio>("3:4");
  const [globalBgColour, setGlobalBgColour] = useState("");
  const [newXmasColour, setNewXmasColour] = useState("");
  const [realXmasColour, setRealXmasColour] = useState("");
  const [globalMonochrome, setGlobalMonochrome] = useState(false);
  const [fnVars, setFnVars] = useState({ colour: "", name: "", skills: "", knownAs: "" });
  const [perspexVars, setPerspexVars] = useState({ number: "", numberColour: "", outfit: "", studioColour: "" });
  const [wordVars, setWordVars] = useState({ word: "", wordColour: "", outfit: "", studioColour: "" });
  const [customPromptText, setCustomPromptText] = useState("");

  // ── Generation state ───────────────────────────────────────────────────────
  const [jobId, setJobId]         = useState<string | null>(null);
  const [cards, setCards]         = useState<CardState[]>([]);
  const [generating, setGenerating] = useState(false);
  const pollRef                   = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Save state ─────────────────────────────────────────────────────────────
  const [saveClientName, setSaveClientName]     = useState("");
  const [savePopoverOpen, setSavePopoverOpen]   = useState<number | null>(null);
  const [savingPortrait, setSavingPortrait]     = useState<number | null>(null);
  const [savingAll, setSavingAll]               = useState(false);
  const [savingAllToLibrary, setSavingAllToLibrary] = useState(false);
  const [downloadingAll, setDownloadingAll]     = useState(false);

  // ── Motion reel state ──────────────────────────────────────────────────────
  const [motionJobMap, setMotionJobMap]         = useState<Record<number, MotionJobState>>({});
  const [savingReel, setSavingReel]             = useState<number | null>(null);
  const [motionPickerOpen, setMotionPickerOpen] = useState<number | null>(null);
  const [motionSelection, setMotionSelection]   = useState<Record<number, string>>({});
  const motionPollRefs = useRef<Record<number, ReturnType<typeof setInterval>>>({});

  useEffect(() => {
    return () => {
      for (const id of Object.values(motionPollRefs.current)) clearInterval(id);
    };
  }, []);

  const fetchCustomPrompts = async () => {
    try {
      const r = await fetch(`${BASE}api/ai-portrait/custom-prompts`);
      if (!r.ok) return;
      const data = await r.json() as { prompts?: { id: number; name: string; promptText: string }[] };
      setCustomPrompts(data.prompts || []);
    } catch { /* ignore — saved prompts are a nice-to-have, not blocking */ }
  };

  useEffect(() => { fetchCustomPrompts(); }, []);

  const handleSavePrompt = async () => {
    if (!savePromptName.trim() || !noPhotoPrompt.trim()) { toast.error("Give the prompt a name first"); return; }
    setSavingPrompt(true);
    try {
      const r = await fetch(`${BASE}api/ai-portrait/custom-prompts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: savePromptName.trim(), promptText: noPhotoPrompt }),
      });
      const data = await r.json() as { prompt?: { id: number; name: string; promptText: string }; error?: string };
      if (!r.ok) throw new Error(data.error || "Failed to save prompt");
      setCustomPrompts((prev) => [data.prompt!, ...prev]);
      setSavePromptName("");
      toast.success("Prompt saved — it'll show up in the list next time");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to save prompt");
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleDeletePrompt = async (id: number) => {
    setCustomPrompts((prev) => prev.filter((p) => p.id !== id));
    try {
      await fetch(`${BASE}api/ai-portrait/custom-prompts/${id}`, { method: "DELETE" });
    } catch { /* already removed from the list — a failed delete just leaves it in the DB, harmless */ }
  };

  // ── Polling ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!jobId) return;
    pollRef.current = setInterval(async () => {
      try {
        const r = await fetch(`${BASE}api/ai-portrait/jobs/${jobId}/status`);
        if (!r.ok) return;
        const data = await r.json() as { cards: CardState[] };
        setCards(data.cards);
        const done = data.cards.every((c) => c.status === "success" || c.status === "failed");
        if (done) {
          clearInterval(pollRef.current!);
          setGenerating(false);
          const failed = data.cards.filter((c) => c.status === "failed").length;
          const ok     = data.cards.filter((c) => c.status === "success").length;
          if (failed === 0) toast.success(`All ${ok} portraits generated.`);
          else              toast.warning(`${ok} generated, ${failed} failed.`);
        }
      } catch { /* silent */ }
    }, 800);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [jobId]);

  // ── File upload ────────────────────────────────────────────────────────────
  const handleFileDrop = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Please upload an image file"); return; }
    setPhotoPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      fd.append("clientName", clientName);
      const r = await fetch(`${BASE}api/ai-portrait/source`, { method: "POST", body: fd });
      const data = await r.json() as AiSourcePhoto & { error?: string };
      if (!r.ok) throw new Error(data.error || "Upload failed");
      setSourcePhoto(data);
      toast.success("Reference photo uploaded");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
      setPhotoPreview(null);
    } finally {
      setUploading(false);
    }
  }, [clientName]);

  // Same Room: optional second photo of the room the clinician should be placed in
  const handleRoomFile = async (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Please upload an image file"); return; }
    setRoomPreview(URL.createObjectURL(file));
    setRoomUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const r = await fetch(`${BASE}api/ai-portrait/background-image`, { method: "POST", body: fd });
      const data = await r.json() as { url?: string; error?: string };
      if (!r.ok || !data.url) throw new Error(data.error || "Room upload failed");
      setRoomPhotoUrl(data.url);
      toast.success("Room photo uploaded");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Room upload failed");
      setRoomPreview(null);
      setRoomPhotoUrl(null);
    } finally {
      setRoomUploading(false);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileDrop(file);
  }, [handleFileDrop]);

  const handleUrlIngest = async () => {
    if (!urlInput.trim()) return;
    setUrlLoading(true);
    try {
      const r = await fetch(`${BASE}api/ai-portrait/source-from-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoUrl: urlInput.trim(), clientName }),
      });
      const data = await r.json() as AiSourcePhoto & { error?: string };
      if (!r.ok) throw new Error(data.error || "Failed");
      setSourcePhoto(data);
      setPhotoPreview(data.photoUrl);
      setShowUrlInput(false);
      toast.success("Reference photo loaded from URL");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to load from URL");
    } finally {
      setUrlLoading(false);
    }
  };

  // ── Preset toggle ──────────────────────────────────────────────────────────
  const togglePreset = (id: string) => {
    setSelectedPresets((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else              next.add(id);
      return next;
    });
  };

  const [activeGender, setActiveGender]   = useState<"women" | "men">("women");
  const [activeSection, setActiveSection] = useState<"new" | "july" | "photo" | "injector" | "homework" | "classy" | "winter" | "tweaked" | "autumn" | "halloween" | "newxmas" | "realxmas" | "tweakedxmas" | "timelessxmas" | "happyfacexmas" | "teviotxmas" | "ryderweb" | "textblaze" | "decnew" | "homeoffice" | "xmasdecs" | "selfies" | "dslr" | "vvshoot" | "stylishbw" | "jill" | "suitsyousir" | "smth" | "stoic" | "offshoulder" | "boardroom" | "adhd" | "xmas" | "xmascouples" | "casual" | "mix" | "dinleys" | "sameroom" | "bailey" | "academy" | "rockgranny" | "rockgrannycolour">("new");
  const [mixSelected, setMixSelected] = useState<Set<string>>(new Set(MIX_PRESETS.map((p) => p.id)));
  const [mixMonth, setMixMonth] = useState(MIX_MONTHS[new Date().getMonth()]);
  const [mixStyle, setMixStyle] = useState(MIX_STYLES[0].value);
  const [menScrubColor, setMenScrubColor] = useState("#453761");

  const selectAll = () => {
    if (activeGender === "men") {
      setSelectedPresets(new Set(MEN_STUDIO_PRESETS.map((p) => p.id)));
    } else {
      setSelectedPresets(new Set(PHOTO_STUDIO_PRESETS.map((p) => p.id)));
    }
  };
  const selectNone  = () => setSelectedPresets(new Set());
  const selectCategory = (ids: string[]) =>
    setSelectedPresets((prev) => { const next = new Set(prev); ids.forEach((id) => next.add(id)); return next; });
  const deselectCategory = (ids: string[]) =>
    setSelectedPresets((prev) => { const next = new Set(prev); ids.forEach((id) => next.delete(id)); return next; });

  // ── Generate without a photo — pure text-to-image, no client photo needed ──
  const handleNoPhotoGenerate = async () => {
    if (!noPhotoPrompt.trim()) { toast.error("Describe what you want the image to show"); return; }
    setNoPhotoGenerating(true);
    setNoPhotoResult(null);
    try {
      const scenario = { id: "text-only", aspectRatio: noPhotoAspect, textOnly: true, promptVars: { customText: noPhotoPrompt } };
      const r = await fetch(`${BASE}api/ai-portrait/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientName, scenarios: [scenario] }),
      });
      const data = await r.json() as { jobId?: string; error?: string };
      if (!r.ok) throw new Error(data.error || "Failed to start generation");
      const jobId = data.jobId!;
      const poll = setInterval(async () => {
        try {
          const sr = await fetch(`${BASE}api/ai-portrait/jobs/${jobId}/status`);
          if (!sr.ok) return;
          const job = await sr.json() as { cards: Array<{ status: string; outputImageUrl?: string; failureReason?: string }> };
          const card = job.cards[0];
          if (!card) return;
          if (card.status === "success") {
            clearInterval(poll);
            setNoPhotoResult(card as CardState);
            setNoPhotoGenerating(false);
            toast.success("Image ready");
          } else if (card.status === "failed") {
            clearInterval(poll);
            setNoPhotoGenerating(false);
            toast.error(card.failureReason || "Generation failed");
          }
        } catch { /* ignore transient network errors */ }
      }, 2500);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed");
      setNoPhotoGenerating(false);
    }
  };

  const handleNoPhotoSave = async () => {
    if (!noPhotoResult?.portraitId) return;
    setNoPhotoSaving(true);
    try {
      const r = await fetch(`${BASE}api/ai-portrait/${noPhotoResult.portraitId}/save-to-library`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applyWatermark: true, clientName }),
      });
      const data = await r.json() as { success?: boolean; error?: string };
      if (!r.ok) throw new Error(data.error || "Save failed");
      toast.success("Saved to Approvals for client review");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setNoPhotoSaving(false);
    }
  };

  // ── Generate ───────────────────────────────────────────────────────────────
  const MAX_PER_JOB = 30;

  const handleGenerate = async (overrideIds?: string[]) => {
    const ids = overrideIds ?? Array.from(selectedPresets);
    if (!sourcePhoto)          { toast.error("Upload a reference photo first"); return; }
    if (ids.length === 0) { toast.error("Select at least one preset"); return; }
    if (ids.length > MAX_PER_JOB) { toast.error(`Select ${MAX_PER_JOB} or fewer presets per run (${ids.length} selected)`); return; }

    const scenarios = ids.map((id) => {
      const preset = findPreset(id);
      const scenario: any = {
        id,
        scrubColor: preset?.hasColour
          ? (MEN_SCRUBS_IDS.includes(id) ? menScrubColor : (presetColours[id]?.trim() || (id.startsWith("np-") || id.startsWith("js-") ? "black" : "navy blue")))
          : undefined,
        aspectRatio,
        ...(id === "ps-fightnight" ? { promptVars: fnVars } : {}),
        ...(id === "ps-perspex-number" ? { promptVars: perspexVars } : {}),
        ...(id === "ps-word-hold" ? { promptVars: wordVars } : {}),
        ...(id === "ps-custom" ? { promptVars: { customText: customPromptText } } : {}),
                  ...(preset?.hasName || preset?.hasHairColour ? { promptVars: { name: presetNames[id], hairColour: presetHairColours[id] } } : {}),
        ...(MIX_SEASONAL_IDS.includes(id) ? { promptVars: { month: mixMonth, mixStyle } } : {}),
        ...(preset?.hasOutfit ? { outfitStyle: presetOutfits[id] || casualOutfit, promptVars: { outfit: presetOutfits[id] || casualOutfit } } : {}),
        ...(id.startsWith("nx-") ? { promptVars: { xmasColour: newXmasColour.trim() || "red" } } : {}),
        ...(id.startsWith("rx-") ? { promptVars: { xmasColour: realXmasColour.trim() || "red" } } : {}),
        ...(id.startsWith("dc-") ? { promptVars: { xmasColour: presetColours[id]?.trim() || DECNEW_PRESETS.find((p) => p.id === id)?.defaultColour || "navy blue" } } : {}),
        ...(id.startsWith("tb-") ? { promptVars: { xmasColour: presetColours[id]?.trim() || TEXTBLAZE_PRESETS.find((p) => p.id === id)?.defaultColour || "red" } } : {}),
        ...(id.startsWith("hw-") ? { scrubColor: presetScrubColours[id]?.trim() || "black", promptVars: { colour: presetColours[id]?.trim() || "white", scrubColour: presetScrubColours[id]?.trim() || "black" } } : {}),
      };
      if ((id.startsWith("sr-") || id.startsWith("ic-") || id === "vv-01" || id === "vv-02" || id === "sto-01" || id.startsWith("osj-")) && roomPhotoUrl) {
        scenario.backgroundImageUrl = roomPhotoUrl;
      }
      if (globalBgColour.trim()) {
        scenario.promptVars = { ...(scenario.promptVars || {}), colour: globalBgColour.trim() };
      }
      if (globalMonochrome) {
        scenario.promptVars = { ...(scenario.promptVars || {}), monochrome: true };
      }
      return scenario;
    });

    setGenerating(true);
    setCards(scenarios.map((s) => ({ scenarioId: s.id, status: "idle" })));

    try {
      const r = await fetch(`${BASE}api/ai-portrait/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourcePhotoId: sourcePhoto.id, clientName, scenarios }),
      });
      const data = await r.json() as { jobId?: string; error?: string };
      if (!r.ok) throw new Error(data.error || "Failed to start generation");
      setJobId(data.jobId!);
      toast.success(`Generating ${scenarios.length} portrait${scenarios.length > 1 ? "s" : ""}. Each takes around 15 seconds.`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed");
      setGenerating(false);
    }
  };

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleSave = async (card: CardState, applyWatermark: boolean) => {
    if (!card.portraitId) return;
    setSavingPortrait(card.portraitId);
    try {
      const r = await fetch(`${BASE}api/ai-portrait/${card.portraitId}/save-to-library`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applyWatermark, clientName: saveClientName || clientName }),
      });
      const data = await r.json() as { success?: boolean; error?: string };
      if (!r.ok) throw new Error(data.error || "Save failed");
      toast.success("Saved to Approvals for client review");
      setSavePopoverOpen(null);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSavingPortrait(null);
    }
  };

  const handleSaveAll = async (applyWatermark: boolean) => {
    const successful = cards.filter((c) => c.status === "success" && c.portraitId);
    if (!successful.length) return;
    setSavingAll(true);
    try {
      const r = await fetch(`${BASE}api/ai-portrait/save-batch-to-library`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ portraitIds: successful.map((c) => c.portraitId!), applyWatermark, clientName }),
      });
      const data = await r.json() as { success?: boolean; count?: number; error?: string };
      if (!r.ok) throw new Error(data.error || "Save failed");
      toast.success(`${data.count} portrait${data.count !== 1 ? "s" : ""} saved to Library`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSavingAll(false);
    }
  };

  const handleSaveAllToLibrary = async () => {
    const successful = cards.filter((c) => c.status === "success" && c.outputImageUrl);
    if (!successful.length) return;
    setSavingAllToLibrary(true);
    try {
      const name = saveClientName || clientName;
      const items = successful.map((c) => ({
        clientName: name || "Unknown",
        postType: "single-image",
        caption: "",
        mediaUrl: c.outputImageUrl!,
        thumbnailUrl: c.outputImageUrl!,
        metadata: { source: "ai-photo-studio", preset: c.scenarioId },
      }));
      const r = await fetch(`${BASE}api/library/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await r.json() as { count?: number; error?: string };
      if (!r.ok) throw new Error(data.error || "Save failed");
      toast.success(`${data.count} image${data.count !== 1 ? "s" : ""} saved to ${name || "library"}'s media library`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSavingAllToLibrary(false);
    }
  };

  // ── Download ───────────────────────────────────────────────────────────────
  const handleDownload = (card: CardState) => {
    if (!card.outputImageUrl) return;
    const preset = findPreset(card.scenarioId);
    const name = (preset?.name ?? card.scenarioId).toLowerCase().replace(/\s+/g, "-");
    const a = document.createElement("a");
    a.href = card.outputImageUrl;
    a.download = `portrait-${name}.png`;
    a.target = "_blank";
    a.click();
  };

  const handleDownloadAll = async () => {
    const successful = cards.filter((c) => c.status === "success" && c.outputImageUrl);
    if (!successful.length) return;
    setDownloadingAll(true);
    const tid = toast.loading(`Packing ${successful.length} portrait${successful.length > 1 ? "s" : ""}…`);
    try {
      const zip = new JSZip();
      await Promise.all(successful.map(async (card) => {
        const preset = findPreset(card.scenarioId);
        const name = (preset?.name ?? card.scenarioId).toLowerCase().replace(/\s+/g, "-");
        const downloadUrl = card.originalImageUrl ?? card.outputImageUrl!;
        const resp = await fetch(downloadUrl);
        zip.file(`portrait-${name}.png`, await resp.blob());
      }));
      const blob = await zip.generateAsync({ type: "blob" });
      const today = new Date().toISOString().slice(0, 10);
      const slug = clientName ? clientName.replace(/\s+/g, "-").toLowerCase() : "client";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `ai-photos-${slug}-${today}.zip`;
      a.click();
      toast.dismiss(tid);
      toast.success("All portraits downloaded");
    } catch {
      toast.dismiss(tid);
      toast.error("Download failed — try individual downloads");
    } finally {
      setDownloadingAll(false);
    }
  };

  // ── Motion reel handler ────────────────────────────────────────────────────
  const downloadReel = async (url: string) => {
    try {
      const resp = await fetch(url);
      const blob = await resp.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `motion-reel-${Date.now()}.mp4`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      toast.error("Download failed");
    }
  };

  const saveReelToLibrary = async (pid: number) => {
    const mj = motionJobMap[pid];
    if (!mj?.jobId) return;
    setSavingReel(pid);
    try {
      const r = await fetch(`${BASE}api/ai-portrait/animate/${mj.jobId}/save-to-library`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientName: saveClientName || clientName }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error((d as { error?: string }).error || "Save failed");
      }
      const { libraryId } = await r.json() as { libraryId?: number };
      setMotionJobMap(prev => ({ ...prev, [pid]: { ...prev[pid], libraryId } }));
      toast.success("Saved to library");
    } catch (e: any) {
      toast.error(e?.message || "Save failed");
    } finally {
      setSavingReel(null);
    }
  };

  const handleAnimate = useCallback(async (card: CardState, motion: string) => {
    if (!card.portraitId) return;
    const id = card.portraitId;
    setMotionPickerOpen(null);
    setMotionJobMap(prev => ({ ...prev, [id]: { jobId: "", status: "queued", progress: 0, message: "Starting…" } }));
    try {
      const res = await fetch(`${BASE}api/ai-portrait/${id}/animate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cameraMotion: motion, clientName }),
      });
      if (!res.ok) {
        const err = await res.json() as { error?: string };
        const msg = err.error ?? "Failed to start";
        setMotionJobMap(prev => ({ ...prev, [id]: { ...prev[id], status: "failed", error: msg } }));
        toast.error(`Motion reel: ${msg}`);
        return;
      }
      const { jobId: mjId } = await res.json() as { jobId: string };
      setMotionJobMap(prev => ({ ...prev, [id]: { ...prev[id], jobId: mjId } }));
      if (motionPollRefs.current[id]) clearInterval(motionPollRefs.current[id]);
      motionPollRefs.current[id] = setInterval(async () => {
        try {
          const sr = await fetch(`${BASE}api/ai-portrait/animate/${mjId}/status`);
          if (sr.status === 404) {
            clearInterval(motionPollRefs.current[id]);
            delete motionPollRefs.current[id];
            setMotionJobMap(prev => ({ ...prev, [id]: { ...prev[id], status: "failed", error: "Job not found — the server may have restarted. Please try again." } }));
            toast.error("Motion reel job was lost. Please try again.");
            return;
          }
          if (!sr.ok) return;
          const job = await sr.json() as MotionJobState;
          setMotionJobMap(prev => ({ ...prev, [id]: { ...prev[id], ...job } }));
          if (job.status === "done" || job.status === "failed") {
            clearInterval(motionPollRefs.current[id]);
            delete motionPollRefs.current[id];
            if (job.status === "done") toast.success("Motion reel ready \u2014 preview and save below");
            else toast.error(`Motion reel failed: ${job.error ?? "Unknown error"}`);
          }
        } catch { /* ignore transient network errors */ }
      }, 5000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to start animation";
      setMotionJobMap(prev => ({ ...prev, [id]: { ...prev[id], status: "failed", error: msg } }));
      toast.error(msg);
    }
  }, [clientName]);

  // ── Computed values ────────────────────────────────────────────────────────
  const doneCount    = cards.filter((c) => c.status === "success" || c.status === "failed").length;
  const successCount = cards.filter((c) => c.status === "success").length;
  const failedCount  = cards.filter((c) => c.status === "failed").length;
  const allDone      = cards.length > 0 && doneCount === cards.length;

  const progressLabel = generating
    ? `Generating ${doneCount} of ${cards.length}…`
    : allDone
      ? `Done — ${successCount} generated${failedCount > 0 ? `, ${failedCount} failed` : ""}`
      : null;

  const presetName = (id: string) => findPreset(id)?.name ?? id;

  return (
    <div className="min-h-[100dvh] w-full bg-background">
      {/* ── Header ── */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border/30 py-4 px-6 md:px-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/hub">
            <img src="/sms-logo.png" alt="Social Media Sister" className="h-8 w-auto object-contain cursor-pointer hover:opacity-80 transition-opacity" />
          </Link>
          <Link href="/hub">
            <Button variant="outline" size="sm" className="text-muted-foreground border-border/40 text-xs">← All Tools</Button>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-violet-400" />
          <span className="font-semibold text-sm hidden sm:inline">AI Photo Studio</span>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-6">
        <div className="border border-violet-500/30 bg-violet-500/5 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <h2 className="font-semibold text-sm">Generate without a photo</h2>
          </div>
          <p className="text-xs text-muted-foreground">No face, no upload — just describe the image and it's generated from scratch. Good for faceless posts.</p>

          {customPrompts.length > 0 && (
            <Select onValueChange={(v) => { const p = customPrompts.find((cp) => String(cp.id) === v); if (p) setNoPhotoPrompt(p.promptText); }}>
              <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Load a saved prompt…" /></SelectTrigger>
              <SelectContent>
                {customPrompts.filter((p) => p.name.startsWith("Homework Shots")).length > 0 && (
                  <SelectItem value="__homework_shots_header" disabled className="text-[10px] uppercase tracking-wide opacity-60">Homework Shots</SelectItem>
                )}
                {customPrompts.filter((p) => p.name.startsWith("Homework Shots")).map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                ))}
                {customPrompts.filter((p) => !p.name.startsWith("Homework Shots")).map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <textarea
            value={noPhotoPrompt}
            onChange={(e) => setNoPhotoPrompt(e.target.value)}
            placeholder="e.g. a woman looking stressed at a desk, natural light, candid photo"
            rows={3}
            className="w-full bg-white/5 border border-border/50 rounded-md px-3 py-2 text-sm"
          />

          <div className="flex items-center gap-2 flex-wrap">
            <Input
              value={savePromptName}
              onChange={(e) => setSavePromptName(e.target.value)}
              placeholder="Name this prompt to save it…"
              className="h-8 text-xs flex-1 min-w-[160px]"
            />
            <Button size="sm" variant="outline" className="h-8 text-xs" onClick={handleSavePrompt} disabled={savingPrompt || !savePromptName.trim() || !noPhotoPrompt.trim()}>
              {savingPrompt ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
              Save prompt
            </Button>
          </div>

          {customPrompts.length > 0 && (
            <div className="flex flex-col gap-2">
              {customPrompts.filter((p) => p.name.startsWith("Homework Shots")).length > 0 && (
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">Homework Shots</span>
                  <div className="flex flex-wrap gap-1.5">
                    {customPrompts.filter((p) => p.name.startsWith("Homework Shots")).map((p) => (
                      <span key={p.id} className="inline-flex items-center gap-1 text-[10px] bg-white/5 border border-border/40 rounded-full px-2 py-1 text-muted-foreground">
                        {p.name}
                        <button onClick={() => handleDeletePrompt(p.id)} className="hover:text-red-400"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {customPrompts.filter((p) => !p.name.startsWith("Homework Shots")).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {customPrompts.filter((p) => !p.name.startsWith("Homework Shots")).map((p) => (
                    <span key={p.id} className="inline-flex items-center gap-1 text-[10px] bg-white/5 border border-border/40 rounded-full px-2 py-1 text-muted-foreground">
                      {p.name}
                      <button onClick={() => handleDeletePrompt(p.id)} className="hover:text-red-400"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 flex-wrap">
            <Select value={noPhotoAspect} onValueChange={(v) => setNoPhotoAspect(v as "1:1" | "3:4" | "9:16")}>
              <SelectTrigger className="w-36 h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1:1">Square 1:1</SelectItem>
                <SelectItem value="3:4">Portrait 3:4</SelectItem>
                <SelectItem value="9:16">Story 9:16</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleNoPhotoGenerate} disabled={noPhotoGenerating || !noPhotoPrompt.trim()} className="bg-violet-600 hover:bg-violet-700 text-white">
              {noPhotoGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate
                </>
              )}
            </Button>
          </div>
          {noPhotoResult && noPhotoResult.outputImageUrl && (
            <div className="pt-2 flex flex-col gap-2 max-w-xs">
              <img src={noPhotoResult.outputImageUrl} alt="Generated" className="rounded-lg border border-border/40" />
              <div className="flex gap-1.5 flex-wrap">
                <Button size="sm" variant="outline" className="flex-1 text-xs h-8" onClick={() => handleDownload(noPhotoResult)}>
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  Download
                </Button>
                <ExportToCanvaButton
                  imageUrl={noPhotoResult.outputImageUrl}
                  name="AI Generated Image"
                  size="sm"
                  className="flex-1 text-xs h-8"
                  label="Canva"
                />
                <Button size="sm" variant="outline" className="flex-1 text-xs h-8" onClick={handleNoPhotoSave} disabled={noPhotoSaving || !noPhotoResult.portraitId}>
                  {noPhotoSaving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <BookImage className="w-3.5 h-3.5 mr-1.5" />}
                  Save
                </Button>
              </div>

              {/* Motion reel section — same generic animate pipeline as the preset results */}
              {noPhotoResult.portraitId && (() => {
                const pid = noPhotoResult.portraitId!;
                const mj = motionJobMap[pid];
                const isActive = mj && mj.status !== "done" && mj.status !== "failed";
                return (
                  <div className="pt-1 border-t border-border/20">
                    {mj?.status === "done" && mj.videoUrl ? (
                      <div className="flex flex-col gap-1.5">
                        <video src={mj.videoUrl} controls loop muted playsInline className="w-full rounded border border-border/30 bg-black" />
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => downloadReel(mj.videoUrl!)}
                            className="flex-1 flex items-center justify-center gap-1 text-[10px] h-6 rounded border border-border/40 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <Download className="w-3 h-3" /> Download
                          </button>
                          {mj.libraryId ? (
                            <span className="flex-1 text-[9px] text-green-500 flex items-center justify-center gap-0.5 shrink-0">
                              <Check className="w-3 h-3" /> Saved
                            </span>
                          ) : (
                            <button
                              onClick={() => saveReelToLibrary(pid)}
                              disabled={savingReel === pid}
                              className="flex-1 flex items-center justify-center gap-1 text-[10px] h-6 rounded border border-green-500/40 text-green-400 hover:bg-green-950/30 transition-colors disabled:opacity-50"
                            >
                              {savingReel === pid ? <Loader2 className="w-3 h-3 animate-spin" /> : <BookImage className="w-3 h-3" />} Save to library
                            </button>
                          )}
                        </div>
                      </div>
                    ) : isActive ? (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] text-muted-foreground truncate">{mj.message}</span>
                          <span className="text-[10px] text-muted-foreground ml-1 shrink-0">{Math.round(mj.progress * 100)}%</span>
                        </div>
                        <div className="h-1 rounded-full bg-muted/30 overflow-hidden">
                          <div className="h-full bg-primary/70 transition-all duration-500 rounded-full" style={{ width: `${Math.round(mj.progress * 100)}%` }} />
                        </div>
                      </div>
                    ) : mj?.status === "failed" ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-red-400 truncate flex-1">{mj.error ?? "Failed"}</span>
                        <button
                          className="text-[10px] text-muted-foreground hover:text-foreground shrink-0"
                          onClick={() => setMotionJobMap(prev => { const n = { ...prev }; delete n[pid]; return n; })}
                        >
                          Retry
                        </button>
                      </div>
                    ) : motionPickerOpen === pid ? (
                      <div className="flex flex-col gap-1.5">
                        <Select value={motionSelection[pid] ?? "cinematic-drift"} onValueChange={(v) => setMotionSelection(prev => ({ ...prev, [pid]: v }))}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {CAMERA_MOTION_OPTIONS.map(o => (
                              <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <div className="flex gap-1.5">
                          <Button size="sm" className="flex-1 text-xs h-8" onClick={() => handleAnimate(noPhotoResult, motionSelection[pid] ?? "cinematic-drift")}>
                            Generate
                          </Button>
                          <Button size="sm" variant="ghost" className="text-xs h-8" onClick={() => setMotionPickerOpen(null)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button size="sm" variant="outline" className="w-full text-xs h-8" onClick={() => setMotionPickerOpen(pid)}>
                        <Film className="w-3.5 h-3.5 mr-1.5" /> Motion Reel
                      </Button>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

        {/* ── LEFT: Reference photo ── */}
        <div className="space-y-5">
          <div>
            <h2 className="font-semibold text-base mb-1">Reference Photo</h2>
            <p className="text-xs text-muted-foreground mb-3">
              One clear photo of the person. Gemini will use their likeness for every selected preset.
            </p>

            <div className="space-y-2 mb-3">
              <Label htmlFor="clientName" className="text-xs">Clinician</Label>
              <Select value={clientName} onValueChange={setClientName}>
                <SelectTrigger id="clientName" className="h-8 text-sm"><SelectValue placeholder="Choose a clinician" /></SelectTrigger>
                <SelectContent>
                  {presets.map((p) => (
                    <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div
              className={`relative rounded-xl border-2 border-dashed transition-colors cursor-pointer ${
                isDragging ? "border-violet-400 bg-violet-500/10" : "border-border/40 hover:border-border/70"
              } ${photoPreview ? "border-solid border-border/40" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !photoPreview && fileInputRef.current?.click()}
            >
              {photoPreview ? (
                <div className="relative">
                  <img src={photoPreview} alt="Reference" className="w-full rounded-xl object-cover max-h-72" />
                  {uploading && (
                    <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-white" />
                    </div>
                  )}
                  {!uploading && (
                    <button
                      className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1 transition-colors"
                      onClick={(e) => { e.stopPropagation(); setPhotoPreview(null); setSourcePhoto(null); }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                  <Upload className="w-8 h-8 text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground">Drop photo here or click to browse</p>
                </div>
              )}
            </div>

            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileDrop(f); }} />

            <div className="mt-2">
              <ApprovedImagesPicker
                clientName={clientName}
                mode="single"
                skipBackgroundRemoval
                large
                label="Choose from approved photos"
                onAddImages={(files) => { if (files[0]) handleFileDrop(files[0]); }}
              />
            </div>

            <button
              className="mt-2 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
              onClick={() => setShowUrlInput(!showUrlInput)}
            >
              <Link2 className="w-3 h-3" />
              {showUrlInput ? "Hide URL input" : "Or load from URL"}
            </button>

            {showUrlInput && (
              <div className="mt-2 flex gap-2">
                <Input
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://..."
                  className="h-8 text-xs flex-1"
                  onKeyDown={(e) => e.key === "Enter" && handleUrlIngest()}
                />
                <Button size="sm" onClick={handleUrlIngest} disabled={urlLoading} className="h-8 text-xs">
                  {urlLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : "Load"}
                </Button>
              </div>
            )}
          </div>

          {/* Aspect ratio */}
          <div className="space-y-2">
            <Label className="text-xs">Output format</Label>
            <Select value={aspectRatio} onValueChange={(v) => setAspectRatio(v as AspectRatio)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASPECT_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Background colour override */}
          <div className="space-y-2">
            <Label className="text-xs">Background colour (optional)</Label>
            <div className="flex items-center gap-2">
              <Input
                value={globalBgColour}
                onChange={(e) => setGlobalBgColour(e.target.value)}
                placeholder="e.g. #f5f0e8, leave blank for default"
                className="h-8 text-xs flex-1 uppercase"
              />
              <div className="w-6 h-6 rounded-md border border-border/40 flex-shrink-0" style={{ backgroundColor: globalBgColour || "transparent" }} />
            </div>
            <p className="text-[10px] text-muted-foreground">Leave blank to use each preset's own backdrop. Set a colour here to force a flat, solid background on every image in this batch.</p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="global-monochrome"
              checked={globalMonochrome}
              onChange={(e) => setGlobalMonochrome(e.target.checked)}
              className="h-3.5 w-3.5"
            />
            <label htmlFor="global-monochrome" className="text-xs text-muted-foreground">Monochrome (black & white)</label>
          </div>

          {selectedPresets.has("ps-fightnight") && (
            <div className="space-y-2 pt-2 border-t border-border/20">
              <Label className="text-xs text-pink-300">Fight Night Entrance details</Label>
              <Input value={fnVars.colour} onChange={(e) => setFnVars((v) => ({ ...v, colour: e.target.value }))} placeholder="Unitard colour (e.g. royal blue)" className="h-8 text-xs" />
              <Input value={fnVars.name} onChange={(e) => setFnVars((v) => ({ ...v, name: e.target.value }))} placeholder="Name on the logo (e.g. THE VIKING)" className="h-8 text-xs" />
              <textarea value={fnVars.skills} onChange={(e) => setFnVars((v) => ({ ...v, skills: e.target.value }))} placeholder={"Stat rows, one per line\nSTRENGTH: 99\nSPEED: 88"} rows={3} className="w-full bg-white/5 border border-border/50 rounded-md px-3 py-2 text-xs" />
              <Input value={fnVars.knownAs} onChange={(e) => setFnVars((v) => ({ ...v, knownAs: e.target.value }))} placeholder="Known as... (e.g. unstoppable in the ring)" className="h-8 text-xs" />
            </div>
          )}
          {selectedPresets.has("ps-perspex-number") && (
      <div className="space-y-2 pt-2 border-t border-border/20">
      <Label className="text-xs text-pink-300">Perspex Number Studio details</Label>
      <Input value={perspexVars.number} onChange={(e) => setPerspexVars((v) => ({ ...v, number: e.target.value }))} placeholder="Number (e.g. 7)" className="h-8 text-xs" />
      <Input value={perspexVars.numberColour} onChange={(e) => setPerspexVars((v) => ({ ...v, numberColour: e.target.value }))} placeholder="Number colour (e.g. hot pink)" className="h-8 text-xs" />
      <Input value={perspexVars.outfit} onChange={(e) => setPerspexVars((v) => ({ ...v, outfit: e.target.value }))} placeholder="Outfit (e.g. black tailored suit)" className="h-8 text-xs" />
      <Input value={perspexVars.studioColour} onChange={(e) => setPerspexVars((v) => ({ ...v, studioColour: e.target.value }))} placeholder="Studio backdrop colour (e.g. pale grey)" className="h-8 text-xs" />
      </div>
        )}
          {selectedPresets.has("ps-word-hold") && (
      <div className="space-y-2 pt-2 border-t border-border/20">
      <Label className="text-xs text-pink-300">Word In Hand Studio details</Label>
      <Input value={wordVars.word} onChange={(e) => setWordVars((v) => ({ ...v, word: e.target.value }))} placeholder="Word (e.g. SLAY)" className="h-8 text-xs" />
          <Input value={wordVars.wordColour} onChange={(e) => setWordVars((v) => ({ ...v, wordColour: e.target.value }))} placeholder="Word colour (e.g. hot pink)" className="h-8 text-xs" />
          <Input value={wordVars.outfit} onChange={(e) => setWordVars((v) => ({ ...v, outfit: e.target.value }))} placeholder="Outfit (e.g. black tailored suit)" className="h-8 text-xs" />
          <Input value={wordVars.studioColour} onChange={(e) => setWordVars((v) => ({ ...v, studioColour: e.target.value }))} placeholder="Studio backdrop colour (e.g. pale grey)" className="h-8 text-xs" />
      </div>
      )}
                   {selectedPresets.has("ps-custom") && (
      <div className="space-y-2 pt-2 border-t border-border/20">
      <Label className="text-xs text-pink-300">Your own prompt</Label>
      <textarea value={customPromptText} onChange={(e) => setCustomPromptText(e.target.value)} placeholder="Type exactly what you want the image to show..." rows={4} className="w-full bg-white/5 border border-border/50 rounded-md px-3 py-2 text-xs" />
      </div>
        )}

          {/* Save client name override */}
          {cards.some((c) => c.status === "success") && (
            <div className="space-y-2 pt-2 border-t border-border/20">
              <Label className="text-xs text-muted-foreground">Save-to-library client name override</Label>
              <Input
                value={saveClientName}
                onChange={(e) => setSaveClientName(e.target.value)}
                placeholder={clientName || "Client name"}
                className="h-8 text-xs"
              />
            </div>
          )}
        </div>

        {/* ── RIGHT: Presets + results ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Preset cards */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-0.5 rounded-lg border border-border/30 p-0.5 bg-muted/20">
                <button
                  onClick={() => setActiveGender("women")}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeGender === "women" ? "bg-violet-600 text-white shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >Women</button>
                <button
                  onClick={() => setActiveGender("men")}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeGender === "men" ? "bg-violet-600 text-white shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >Men</button>
              </div>
              <div className="flex gap-2">
                <button className="text-xs text-muted-foreground hover:text-foreground transition-colors" onClick={selectAll}>All</button>
                <span className="text-muted-foreground/40 text-xs">·</span>
                <button className="text-xs text-muted-foreground hover:text-foreground transition-colors" onClick={selectNone}>None</button>
              </div>
            </div>

            {activeGender === "women" && (<>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {[
                { key: "new", label: "New Portraits" },
                { key: "july", label: "July 2nd Shoot" },
                { key: "photo", label: "Photo Studio" },
                { key: "injector", label: "Injector Collection" },
                { key: "homework", label: "Homework Shots" },
                { key: "classy", label: "CLASSY CORPORATE" },
                { key: "winter", label: "WINTER WOOLIES" },
                { key: "sameroom", label: "Same Room" },
                { key: "bailey", label: "DAVID BAILEY" },
                { key: "academy", label: "Academy" },
                { key: "rockgranny", label: "ROCK n ROLL GRANNY" },
                { key: "rockgrannycolour", label: "ROCK n ROLL GRANNY COLOUR" },
                { key: "tweaked", label: "TWEAKED" },
                { key: "tweakedxmas", label: "TWEAKED XMAS" },
                { key: "timelessxmas", label: "TIMELESS XMAS" },
                { key: "happyfacexmas", label: "HAPPYFACEXMAS" },
                { key: "teviotxmas", label: "TEVIOT XMAS" },
                { key: "ryderweb", label: "RYDERWEB" },
                { key: "autumn", label: "AUTUMN" },
                { key: "halloween", label: "HALLOWEEN" },
                { key: "newxmas", label: "NEW XMAS" },
                { key: "realxmas", label: "REALISTIC XMAS" },
                { key: "textblaze", label: "TEXTBLAZE" },
                { key: "decnew", label: "DECNEW" },
                { key: "homeoffice", label: "HOME OFFICE" },
                { key: "xmasdecs", label: "XMAS DECS" },
                { key: "selfies", label: "SELFIES" },
                { key: "dslr", label: "DSLR" },
                { key: "vvshoot", label: "VV- SHOOT" },
                { key: "stylishbw", label: "STYLISHBW" },
                { key: "jill", label: "Jill" },
                { key: "suitsyousir", label: "SUITS YOU SIR" },
                { key: "smth", label: "SMT&H" },
                { key: "stoic", label: "STOIC" },
                { key: "offshoulder", label: "OFFSHOULDER" },
                { key: "boardroom", label: "BOARDROOM" },
                { key: "adhd", label: "ADHD" },
                { key: "xmas", label: "XMAS" },
                { key: "casual", label: "CASUAL" },
                { key: "mix", label: "Mix" },
              ].sort((a, b) => a.label.localeCompare(b.label, "en-GB", { sensitivity: "base", ignorePunctuation: true })).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => { setActiveSection(tab.key as typeof activeSection); if (tab.key === "rockgranny" || tab.key === "rockgrannycolour") setAspectRatio("9:16"); }}
                  className={`rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                    activeSection === tab.key
                      ? "border-pink-500/60 bg-gradient-to-br from-pink-500/30 to-pink-500/10 shadow-lg"
                      : "border-border/30 bg-gradient-to-br from-pink-500/10 to-pink-500/0 hover:border-pink-500/50"
                  }`}
                >
                  <span className={`block text-base font-semibold ${activeSection === tab.key ? "text-pink-300" : "text-foreground"}`}>{tab.label}</span>
                </button>
              ))}
            </div>

            {activeSection === "new" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">New Portraits</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {NEW_PORTRAITS_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "july" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">July 2nd Shoot</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {JULY_2ND_SHOOT_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "classy" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">CLASSY CORPORATE</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {CLASSY_CORPORATE_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}


{activeSection === "winter" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">WINTER WOOLIES</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {WINTER_WOOLIES_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "dinleys" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">DINLEYS</p>
<p className="text-xs text-muted-foreground mb-3">Dr Justin and Dr Lisa together. Upload their photo, then pick from 5 clinic scrubs (him in white, her in black), 5 lifestyle, 5 winter and 5 professional studio shots, plus 10 artistic portraiture extras.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {DINLEYS_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "sameroom" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">SAME ROOM</p>
<p className="text-xs text-muted-foreground mb-3">Upload a photo of her in her own room and each shot keeps your exact background, angle and lighting, puts her in black scrubs and changes only the pose. Or add a separate room photo below and she is placed into that room instead. Tick the poses you want.</p>

            <div className="mb-3 rounded-lg border border-dashed border-border/50 p-3">
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-medium mb-2">Room photo (optional)</p>
              {roomPreview ? (
                <div className="flex items-center gap-3">
                  <img src={roomPreview} alt="Room" className="h-20 w-28 object-cover rounded border border-border/40" />
                  <div className="text-xs text-muted-foreground">
                    {roomUploading ? "Uploading room photo..." : "She will be placed into this room."}
                    {!roomUploading && (
                      <button
                        type="button"
                        className="block mt-1 text-violet-400 hover:underline"
                        onClick={() => { setRoomPreview(null); setRoomPhotoUrl(null); }}
                      >
                        Remove room photo
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="text-xs px-3 py-2 rounded border border-border/50 hover:border-violet-500/50 hover:bg-violet-500/10 transition-colors"
                  onClick={() => roomInputRef.current?.click()}
                >
                  Upload the room photo
                </button>
              )}
              <input
                ref={roomInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleRoomFile(f); e.target.value = ""; }}
              />
              <p className="text-[11px] text-muted-foreground/70 mt-2">Upload the clinician photo in the main box at the top as usual. With a room photo added, the background in the clinician photo is ignored.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {SAME_ROOM_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "bailey" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">DAVID BAILEY</p>
<p className="text-xs text-muted-foreground mb-3">Black and white editorial studio portraits in black scrubs, inspired by David Bailey. Face lock on, so it stays you. Upload one clear photo and tick the shots you want.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {BAILEY_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "academy" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">ACADEMY</p>
<p className="text-xs text-muted-foreground mb-3">Upload one clear photo of the trainer. Ten training academy shots, all in black scrubs, with the identity and realism instructions added to every prompt so the whole set looks like one person on one training day. Tick the ones you want.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {ACADEMY_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "rockgranny" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">ROCK n ROLL GRANNY</p>
<p className="text-xs text-muted-foreground mb-3">Ten black and white rock and roll portraits, all vertical 9:16. Upload one clear photo of her and the same character lock goes on every shot, so it stays one woman throughout. Tick the ones you want.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {ROCK_GRANNY_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "rockgrannycolour" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">ROCK n ROLL GRANNY COLOUR</p>
<p className="text-xs text-muted-foreground mb-3">Ten rock and roll portraits in rich colour, all vertical 9:16, new scenes but the same woman and the same look as the black and white set. Upload one clear photo of her and the same character lock goes on every shot, so it stays one woman throughout. Tick the ones you want.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {ROCK_GRANNY_COLOUR_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "tweaked" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">TWEAKED</p>
<p className="text-xs text-muted-foreground mb-3">Leopard print home furnishings, hot pink pumpkins and leaves, and jumpers in black, hot pink, leopard print or white.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {TWEAKED_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "autumn" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">AUTUMN</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {AUTUMN_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "halloween" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">HALLOWEEN</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {HALLOWEEN_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "newxmas" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">NEW XMAS</p>
<p className="text-xs text-muted-foreground mb-3">Ten stylish, hyper realistic Christmas portraits. Pick one colour and every article in every image (gift wrap, baubles, hats, scarves, ribbon) matches it.</p>
<div className="mb-4 space-y-2" onClick={(e) => e.stopPropagation()}>
  <Label className="text-xs">Christmas colour for all articles</Label>
  <div className="flex flex-wrap gap-2">
    {NEW_XMAS_SWATCHES.map((sw) => (
      <button
        key={sw.name}
        type="button"
        title={sw.name}
        onClick={() => setNewXmasColour(sw.name)}
        className={`w-7 h-7 rounded-full border-2 transition-all ${newXmasColour === sw.name ? "border-violet-500 scale-110" : "border-border/40"}`}
        style={{ backgroundColor: sw.hex }}
      />
    ))}
  </div>
  <Input
    value={newXmasColour}
    onChange={(e) => setNewXmasColour(e.target.value)}
    placeholder="or type any colour, e.g. dusky rose (blank = red)"
    className="h-8 text-xs"
  />
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); NEW_XMAS_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all 10
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {NEW_XMAS_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <p className="text-sm font-medium leading-snug">{preset.name}</p>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "realxmas" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">REALISTIC XMAS</p>
<p className="text-xs text-muted-foreground mb-3">Ten glamorous, believable Christmas portraits. A fine strip of tinsel, no hat, no ballgowns and just the one bauble. Pick one colour and the tinsel, scarf and bauble all match it.</p>
<div className="mb-4 space-y-2" onClick={(e) => e.stopPropagation()}>
  <Label className="text-xs">Christmas colour for tinsel, scarf and bauble</Label>
  <div className="flex flex-wrap gap-2">
    {NEW_XMAS_SWATCHES.map((sw) => (
      <button
        key={sw.name}
        type="button"
        title={sw.name}
        onClick={() => setRealXmasColour(sw.name)}
        className={`w-7 h-7 rounded-full border-2 transition-all ${realXmasColour === sw.name ? "border-violet-500 scale-110" : "border-border/40"}`}
        style={{ backgroundColor: sw.hex }}
      />
    ))}
  </div>
  <Input
    value={realXmasColour}
    onChange={(e) => setRealXmasColour(e.target.value)}
    placeholder="or type any colour, e.g. dusky rose (blank = red)"
    className="h-8 text-xs"
  />
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); REALISTIC_XMAS_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all 10
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {REALISTIC_XMAS_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <p className="text-sm font-medium leading-snug">{preset.name}</p>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "tweakedxmas" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">TWEAKED XMAS</p>
<p className="text-xs text-muted-foreground mb-3">Twenty kitsch, tongue in cheek Christmas portraits. Leopard print decorations, black clothes and hot pink accents. The palette is fixed, so there is no colour to pick.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); TWEAKED_XMAS_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all 20
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {TWEAKED_XMAS_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <p className="text-sm font-medium leading-snug">{preset.name}</p>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "timelessxmas" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">TIMELESS XMAS</p>
<p className="text-xs text-muted-foreground mb-3">Twenty elegant Christmas portraits. Black clothes with white and silver accents. The palette is fixed, so there is no colour to pick.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); TIMELESS_XMAS_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all 20
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {TIMELESS_XMAS_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <p className="text-sm font-medium leading-snug">{preset.name}</p>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "happyfacexmas" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">HAPPYFACEXMAS</p>
<p className="text-xs text-muted-foreground mb-3">Twenty art deco Christmas portraits. Black sets with subtle gold and a bright bold tailored suit in every shot. Face lock and hyper realism are on for every one, and tattoos are picked up from the photo exactly as they are.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); HAPPYFACE_XMAS_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all 20
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {HAPPYFACE_XMAS_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <p className="text-sm font-medium leading-snug">{preset.name}</p>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "teviotxmas" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">TEVIOT XMAS</p>
<p className="text-xs text-muted-foreground mb-3">Ten luxury Christmas portraits in turquoise and purple. Face lock and hyper realism are on for every one. The palette is fixed, so there is no colour to pick.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); TEVIOT_XMAS_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all 10
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {TEVIOT_XMAS_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <p className="text-sm font-medium leading-snug">{preset.name}</p>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "ryderweb" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">RYDERWEB</p>
<p className="text-xs text-muted-foreground mb-3">Seventeen 3:2 landscape images for The Ryder Clinic website blog, one per topic, each with the doctor and a scene that matches it. Outfits rotate through salmon pink, brown and bottle green suits and floral blouses with plain trousers, all in a cream clinic. Face lock and hyper realism are on for every one, so there is nothing to pick.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); RYDERWEB_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all 17
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {RYDERWEB_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <p className="text-sm font-medium leading-snug">{preset.name}</p>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "textblaze" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">TEXTBLAZE</p>
<p className="text-xs text-muted-foreground mb-3">All your TextBlaze image prompts in one place, grouped by their TextBlaze folder. Face lock is on for every one. Where a prompt has a colour, tick it and type the colour you want (blank uses the TextBlaze default). Tick up to 30 per run.</p>
{TEXTBLAZE_GROUPS.map((group) => (
  <div key={group} className="mb-5">
    <div className="flex items-center gap-3 mb-2">
      <p className="text-xs font-bold uppercase tracking-wide">{group}</p>
      <button
        type="button"
        className="text-[11px] underline text-muted-foreground"
        onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); TEXTBLAZE_PRESETS.filter((p) => p.group === group).forEach((p) => n.add(p.id)); return n; })}
      >
        Select this folder
      </button>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
      {TEXTBLAZE_PRESETS.filter((p) => p.group === group).map((preset) => {
        const isSelected = selectedPresets.has(preset.id);
        return (
          <div
            key={preset.id}
            className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
              isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
            }`}
            onClick={() => togglePreset(preset.id)}
          >
            <div className="flex items-start gap-2.5">
              <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
              }`}>
                {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-snug">{preset.name}</p>
                {preset.defaultColour && (
                  <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                    colour
                  </Badge>
                )}
                {preset.defaultColour && isSelected && (
                  <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={presetColours[preset.id] ?? ""}
                      onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                      placeholder={`colour (default ${preset.defaultColour})`}
                      className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  </div>
))}
</>
)}

{activeSection === "decnew" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">DECNEW</p>
<p className="text-xs text-muted-foreground mb-3">Your TextBlaze December prompts plus the clientshots prompts. Face lock and hyper realism are on for every one that features her. Where a prompt has a colour, tick it and type the colour you want (blank uses navy blue).</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); DECNEW_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {DECNEW_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {DECNEW_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
            {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "xmasdecs" && <XmasDecsPanel clientName={clientName} />}

{activeSection === "homeoffice" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">HOME OFFICE</p>
<p className="text-xs text-muted-foreground mb-3">Ten home office images, each with a pink retro item. Black jumper, black mini skirt, black tights, black knee boots and a blonde long bob on every one. Face lock and hyper realism are on.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); HOMEOFFICE_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {HOMEOFFICE_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {HOMEOFFICE_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
            {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "selfies" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">SELFIES</p>
<p className="text-xs text-muted-foreground mb-3">Twelve mirror selfies of the client in different outfits and settings. Face lock and hyper realism are on.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); SELFIES_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {SELFIES_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {SELFIES_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
            {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "dslr" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">DSLR</p>
<p className="text-xs text-muted-foreground mb-3">Upload one selfie and select the cards. Ten real looking photographs in medium format, large format and 35mm. Same clothes and room as the selfie, no beautifying, flaws kept.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); DSLR_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {DSLR_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {DSLR_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "stylishbw" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">STYLISHBW</p>
<p className="text-xs text-muted-foreground mb-3">Upload your reference photo in the main box at the top. Twenty eight hyper realistic medium format power dressing portraits: waistcoat, black dress, black suit, navy pinstripe and silk blouses, typing, texting, arms folded, sipping red wine or Yorkshire tea, or holding a massive speech bubble, in a white studio, a psychology bookcase office or a coffee shop. Mouth closed, normal flaws kept.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); STYLISHBW_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {STYLISHBW_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {STYLISHBW_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "jill" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">JILL</p>
<p className="text-xs text-muted-foreground mb-3">Upload the reference photo in the main box at the top. Fifteen catalogue style corporate recruitment images, each scene in three outfit levels (smart, professional and casual): typing at a desk in a bright modern workspace, talking to a client, party hat and champagne with her out of focus, holding a paper saying Thank you for 2026, and interviewing a candidate. No glamorisation, face lock on every image.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); JILL_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {JILL_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {JILL_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "suitsyousir" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">SUITS YOU SIR</p>
<p className="text-xs text-muted-foreground mb-3">Upload your reference photo in the main box at the top. Ten business poses in bold colourful power suits, each a different colour, on a clean white studio background lit like a professional headshot day. Hyper realistic, face lock on every image.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); SUITS_YOU_SIR_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {SUITS_YOU_SIR_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {SUITS_YOU_SIR_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "smth" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">SMT&amp;H</p>
<p className="text-xs text-muted-foreground mb-3">Upload your reference photo in the main box at the top. Twelve poses copied from the VV- SHOOT, in a fitted black suit on a turquoise studio backdrop, luxury retro styling. Closed mouth smile, hyper realistic, face lock on every image. For Social Media Tips and Hacks.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); SMTH_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {SMTH_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {SMTH_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "vvshoot" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">VV- SHOOT</p>
<p className="text-xs text-muted-foreground mb-3">Upload your reference photo in the main box at the top. Twelve studio shots: drum kit, guitar, desk, plain white and five quirky business portraits. Mouth closed, hyper realistic, no glamourising. Add the drum kit photo below for the two drum shots.</p>
<div className="mb-3 rounded-lg border border-dashed border-border/50 p-3" onClick={(e) => e.stopPropagation()}>
  <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-medium mb-2">Drum kit photo (optional)</p>
  {roomPreview ? (
    <div className="flex items-center gap-3">
      <img src={roomPreview} alt="Drum kit" className="h-20 w-28 object-cover rounded border border-border/40" />
      <div className="text-xs text-muted-foreground">
        {roomUploading ? "Uploading drum kit photo..." : "Used for the two drum shots."}
        {!roomUploading && (
          <button type="button" className="block mt-1 text-violet-400 hover:underline" onClick={() => { setRoomPreview(null); setRoomPhotoUrl(null); }}>
            Remove drum kit photo
          </button>
        )}
      </div>
    </div>
  ) : (
    <button type="button" className="text-xs px-3 py-2 rounded border border-border/50 hover:border-violet-500/50 hover:bg-violet-500/10 transition-colors" onClick={() => roomInputRef.current?.click()}>
      Upload the drum kit photo
    </button>
  )}
  <input
    ref={roomInputRef}
    type="file"
    accept="image/*"
    className="hidden"
    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleRoomFile(f); e.target.value = ""; }}
  />
</div>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); VV_SHOOT_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {VV_SHOOT_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {VV_SHOOT_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "stoic" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">STOIC</p>
<p className="text-xs text-muted-foreground mb-3">Upload your reference photo in the main box at the top. Two studio shots: reading the Stoics book beside a Marcus Aurelius bust, and a full bleed Carl Jung backdrop. Mouth closed, hyper realistic. Add the book cover photo below for the book shot.</p>
<div className="mb-3 rounded-lg border border-dashed border-border/50 p-3" onClick={(e) => e.stopPropagation()}>
  <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-medium mb-2">Book cover photo</p>
  {roomPreview ? (
    <div className="flex items-center gap-3">
      <img src={roomPreview} alt="Book" className="h-20 w-28 object-cover rounded border border-border/40" />
      <div className="text-xs text-muted-foreground">
        {roomUploading ? "Uploading book photo..." : "Used for the book shot."}
        {!roomUploading && (
          <button type="button" className="block mt-1 text-violet-400 hover:underline" onClick={() => { setRoomPreview(null); setRoomPhotoUrl(null); }}>
            Remove book photo
          </button>
        )}
      </div>
    </div>
  ) : (
    <button type="button" className="text-xs px-3 py-2 rounded border border-border/50 hover:border-violet-500/50 hover:bg-violet-500/10 transition-colors" onClick={() => roomInputRef.current?.click()}>
      Upload the book cover photo
    </button>
  )}
  <input
    ref={roomInputRef}
    type="file"
    accept="image/*"
    className="hidden"
    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleRoomFile(f); e.target.value = ""; }}
  />
</div>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); STOIC_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {STOIC_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {STOIC_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "offshoulder" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">OFFSHOULDER</p>
<p className="text-xs text-muted-foreground mb-3">Upload your reference photo in the main box at the top. Thirty shots in skinny navy or stone washed jeans and a black off the shoulder jumper: sofas, reading, typing, Zoom, tea and dog walks. Reference photo below: the tattoo arm photo for shots 1 to 26, then swap it for the dog and husband photo for the last four dog walks. Mouth closed, hyper realistic.</p>
<div className="mb-3 rounded-lg border border-dashed border-border/50 p-3" onClick={(e) => e.stopPropagation()}>
  <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-medium mb-2">Reference collage</p>
  {roomPreview ? (
    <div className="flex items-center gap-3">
      <img src={roomPreview} alt="Collage" className="h-20 w-28 object-cover rounded border border-border/40" />
      <div className="text-xs text-muted-foreground">
        {roomUploading ? "Uploading collage..." : "Used for the tattoo, dog and husband."}
        {!roomUploading && (
          <button type="button" className="block mt-1 text-violet-400 hover:underline" onClick={() => { setRoomPreview(null); setRoomPhotoUrl(null); }}>
            Remove collage
          </button>
        )}
      </div>
    </div>
  ) : (
    <button type="button" className="text-xs px-3 py-2 rounded border border-border/50 hover:border-violet-500/50 hover:bg-violet-500/10 transition-colors" onClick={() => roomInputRef.current?.click()}>
      Upload the reference collage
    </button>
  )}
  <input
    ref={roomInputRef}
    type="file"
    accept="image/*"
    className="hidden"
    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleRoomFile(f); e.target.value = ""; }}
  />
</div>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); OSJ_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {OSJ_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {OSJ_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "boardroom" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">BOARDROOM</p>
<p className="text-xs text-muted-foreground mb-3">Upload your reference photo in the main box at the top. Fifteen shots in a black tailored business suit and a luxury blouse, in twelve different offices, talking with women and men in suits. Mouth closed, hyper realistic.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); BIZ_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {BIZ_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {BIZ_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "adhd" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">ADHD</p>
<p className="text-xs text-muted-foreground mb-3">Upload your reference photo in the main box at the top. Five portraits with an illustrated brain floating above your head and the word ADHD. Mouth closed.</p>
<div className="mb-4" onClick={(e) => e.stopPropagation()}>
  <button
    type="button"
    className="text-[11px] underline text-muted-foreground"
    onClick={() => setSelectedPresets((prev) => { const n = new Set(prev); ADHD_PRESETS.forEach((p) => n.add(p.id)); return n; })}
  >
    Select all {ADHD_PRESETS.length}
  </button>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
  {ADHD_PRESETS.map((preset) => {
    const isSelected = selectedPresets.has(preset.id);
    return (
      <div
        key={preset.id}
        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
          isSelected ? "border-violet-500/70 bg-violet-500/10" : "border-border/30 hover:border-border/60 hover:bg-muted/20"
        }`}
        onClick={() => togglePreset(preset.id)}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
          }`}>
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.defaultColour && (
              <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                colour
              </Badge>
            )}
            {preset.defaultColour && isSelected && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={presetColours[preset.id] ?? ""}
                  onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                  placeholder={`colour (default ${preset.defaultColour})`}
                  className="w-full h-7 rounded border border-border/40 bg-background px-2 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>
</>
)}

{activeSection === "xmas" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">XMAS</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {XMAS_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "xmascouples" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">XMAS COUPLES</p>

            <p className="text-xs text-muted-foreground mb-3">Upload a photo of the two of them together. 30 festive shots, the first 8 in clinic scrubs (him in white, her in black).</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {XMAS_COUPLES_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "casual" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">CASUAL</p>
<p className="text-xs text-muted-foreground mb-3">Every shot is set in a hot pink office. Pick the outfit below, all in black.</p>

            <div className="mb-4 rounded-lg border border-pink-500/30 bg-pink-500/5 p-3">
              <label className="block text-xs font-medium mb-1.5">Outfit for every image in this section</label>
              <select
                value={casualOutfit}
                onChange={(e) => setCasualOutfit(e.target.value)}
                className="w-full sm:w-72 text-xs bg-background border border-border/50 rounded px-2 py-1.5 focus:outline-none focus:border-pink-500/50"
              >
                {CASUAL_OUTFITS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <p className="text-[11px] text-muted-foreground/70 mt-1.5">Tick a shot to change the outfit for that one picture only.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {CASUAL_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <select
                              value={presetOutfits[preset.id] ?? ""}
                              onChange={(e) => setPresetOutfits((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            >
                              <option value="">Use the section outfit</option>
                              {CASUAL_OUTFITS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

</>
)}

{activeSection === "mix" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">MIX</p>
<p className="text-xs text-muted-foreground mb-3">16 images in four sets of four. Everything is ticked to start with, untick anything you do not want, then use the Mix button below.</p>

            <div className="mb-4 rounded-lg border border-pink-500/30 bg-pink-500/5 p-3">
              <p className="text-xs font-medium mb-2">Seasonal set</p>
              <div className="flex flex-wrap gap-3">
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Month</label>
                  <select
                    value={mixMonth}
                    onChange={(e) => setMixMonth(e.target.value)}
                    className="w-40 text-xs bg-background border border-border/50 rounded px-2 py-1.5 focus:outline-none focus:border-pink-500/50"
                  >
                    {MIX_MONTHS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Style</label>
                  <select
                    value={mixStyle}
                    onChange={(e) => setMixStyle(e.target.value)}
                    className="w-72 text-xs bg-background border border-border/50 rounded px-2 py-1.5 focus:outline-none focus:border-pink-500/50"
                  >
                    {MIX_STYLES.map((st) => (
                      <option key={st.value} value={st.value}>{st.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {MIX_GROUPS.map((group) => (
              <div key={group.label} className="mb-4">
                <p className="text-xs font-medium">{group.label}</p>
                <p className="text-[11px] text-muted-foreground/70 mb-2">{group.note}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
                  {group.presets.map((preset) => {
                    const isSelected = mixSelected.has(preset.id);
                    return (
                      <div
                        key={preset.id}
                        className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                          isSelected
                            ? "border-violet-500/70 bg-violet-500/10"
                            : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                        }`}
                        onClick={() => setMixSelected((prev) => {
                          const next = new Set(prev);
                          if (next.has(preset.id)) next.delete(preset.id); else next.add(preset.id);
                          return next;
                        })}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                            isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                          }`}>
                            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                          </div>
                          <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="mt-2 flex items-center gap-3 flex-wrap">
              <Button
                onClick={() => handleGenerate(MIX_PRESETS.filter((p) => mixSelected.has(p.id)).map((p) => p.id))}
                disabled={generating || mixSelected.size === 0 || !sourcePhoto}
                className="bg-pink-600 hover:bg-pink-700 text-white"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {progressLabel}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate the Mix ({mixSelected.size})
                  </>
                )}
              </Button>
              {!sourcePhoto && (
                <p className="text-xs text-muted-foreground">Upload a reference photo to continue</p>
              )}
            </div>

</>
)}

{activeSection === "photo" && (
<>
<p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium mb-2">Women — Photo Studio</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {PHOTO_STUDIO_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            scrubs colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}

{activeSection === "injector" && (
<>
{/* ── Injector Collection ── */}
            <div className="mt-6 border-t border-border/20 pt-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium">Injector Collection</p>
                <button className="text-xs text-muted-foreground hover:text-foreground transition-colors" onClick={() => deselectCategory(INJECTOR_COLLECTION_PRESETS.map((p) => p.id))}>Clear all</button>
              </div>
              <p className="text-xs text-muted-foreground mb-4">100 presets across 10 categories. Select up to 30 per generation run.</p>

              <div className="mb-4 rounded-lg border border-dashed border-border/50 p-3">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-medium mb-2">Clinic room photo (optional)</p>
                {roomPreview ? (
                  <div className="flex items-center gap-3">
                    <img src={roomPreview} alt="Clinic room" className="h-20 w-28 object-cover rounded border border-border/40" />
                    <div className="text-xs text-muted-foreground">
                      {roomUploading ? "Uploading room photo..." : "Every ticked shot will be set in this room."}
                      {!roomUploading && (
                        <button
                          type="button"
                          className="block mt-1 text-violet-400 hover:underline"
                          onClick={() => { setRoomPreview(null); setRoomPhotoUrl(null); }}
                        >
                          Remove room photo
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="text-xs px-3 py-2 rounded border border-border/50 hover:border-violet-500/50 hover:bg-violet-500/10 transition-colors"
                    onClick={() => roomInputRef.current?.click()}
                  >
                    Upload the clinic room photo
                  </button>
                )}
                <input
                  ref={roomInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleRoomFile(f); e.target.value = ""; }}
                />
                <p className="text-[11px] text-muted-foreground/70 mt-2">Her outfit and pose stay as the preset, but she is placed into your room. Leave it empty and the shots use the preset backgrounds as before.</p>
              </div>

              <div className="space-y-5">
                {INJECTOR_COLLECTION_CATEGORIES.map((cat) => {
                  const catPresets = INJECTOR_COLLECTION_PRESETS.filter((p) => cat.presetIds.includes(p.id));
                  const allCatSelected = cat.presetIds.every((id) => selectedPresets.has(id));
                  const noneCatSelected = cat.presetIds.every((id) => !selectedPresets.has(id));
                  return (
                    <div key={cat.label}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-medium text-foreground/70">{cat.label}</span>
                        <div className="flex gap-2">
                          <button
                            className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                            onClick={() => allCatSelected ? deselectCategory(cat.presetIds) : selectCategory(cat.presetIds)}
                          >
                            {allCatSelected ? "None" : noneCatSelected ? "All" : "All"}
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                        {catPresets.map((preset) => {
                          const isSelected = selectedPresets.has(preset.id);
                          return (
                            <div
                              key={preset.id}
                              className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                                isSelected
                                  ? "border-violet-500/70 bg-violet-500/10"
                                  : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                              }`}
                              onClick={() => togglePreset(preset.id)}
                            >
                              <div className="flex items-start gap-2">
                                <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                                  isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                                }`}>
                                  {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium leading-snug">{preset.name}</p>
                                  {preset.hasColour && (
                                    <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                                      scrubs colour
                                    </Badge>
                                  )}
                                  {preset.hasColour && isSelected && (
                                    <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                                      <input
                                        type="text"
                                        value={presetColours[preset.id] ?? ""}
                                        onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                                        placeholder="e.g. navy blue"
                                        className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            
</>
)}

{activeSection === "homework" && (
<>
<div className="flex items-center justify-between mb-2">
  <p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-medium">Homework Shots</p>
  <div className="flex items-center gap-3">
    <button className="text-xs text-muted-foreground hover:text-foreground transition-colors" onClick={() => selectCategory(HOMEWORK_SHOTS_PRESETS.map((p) => p.id))}>Select all</button>
    <button className="text-xs text-muted-foreground hover:text-foreground transition-colors" onClick={() => deselectCategory(HOMEWORK_SHOTS_PRESETS.map((p) => p.id))}>Clear all</button>
  </div>
</div>
<div className="flex flex-wrap items-end gap-2 mb-3 p-2 rounded-lg border border-border/30 bg-muted/10">
  <div className="flex-1 min-w-[140px]">
    <label className="block text-[10px] uppercase tracking-wide text-muted-foreground/60 mb-1">Background colour (all 20)</label>
    <input
      type="text"
      value={bulkBackdropColour}
      onChange={(e) => setBulkBackdropColour(e.target.value)}
      placeholder="e.g. navy blue"
      className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
    />
  </div>
  <div className="flex-1 min-w-[140px]">
    <label className="block text-[10px] uppercase tracking-wide text-muted-foreground/60 mb-1">Scrubs colour (all 20)</label>
    <input
      type="text"
      value={bulkScrubColour}
      onChange={(e) => setBulkScrubColour(e.target.value)}
      placeholder="e.g. black"
      className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-fuchsia-500/50"
    />
  </div>
  <Button
    type="button"
    size="sm"
    variant="secondary"
    className="h-8 text-xs"
    onClick={() => {
      const ids = HOMEWORK_SHOTS_PRESETS.map((p) => p.id);
      if (bulkBackdropColour.trim()) {
        setPresetColours((prev) => { const next = { ...prev }; ids.forEach((id) => { next[id] = bulkBackdropColour; }); return next; });
      }
      if (bulkScrubColour.trim()) {
        setPresetScrubColours((prev) => { const next = { ...prev }; ids.forEach((id) => { next[id] = bulkScrubColour; }); return next; });
      }
      toast.success("Applied to all 20 Homework Shots");
    }}
  >
    Apply to all 20
  </Button>
</div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {HOMEWORK_SHOTS_PRESETS.map((preset) => {
                const isSelected = selectedPresets.has(preset.id);
                return (
                  <div
                    key={preset.id}
                    className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                      isSelected
                        ? "border-violet-500/70 bg-violet-500/10"
                        : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                    }`}
                    onClick={() => togglePreset(preset.id)}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{preset.name}</p>
                        {preset.hasColour && (
                          <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                            background colour
                          </Badge>
                        )}
                        {preset.hasColour && isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetColours[preset.id] ?? ""}
                              onChange={(e) => setPresetColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. navy blue"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50"
                            />
                          </div>
                        )}
                        <Badge variant="outline" className="mt-1 ml-1 text-[10px] px-1.5 py-0 border-fuchsia-500/30 text-fuchsia-400">
                          scrubs colour
                        </Badge>
                        {isSelected && (
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={presetScrubColours[preset.id] ?? ""}
                              onChange={(e) => setPresetScrubColours((prev) => ({ ...prev, [preset.id]: e.target.value }))}
                              placeholder="e.g. black"
                              className="w-full text-xs bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-fuchsia-500/50"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>


</>
)}



</>)}

            {activeGender === "men" && (() => {
              const menCategories = [
                { label: "Colour Portraits", ids: MEN_COLOUR_IDS, scrubPicker: false },
                { label: "David Bailey Editorial — Black & White", ids: MEN_BAILEY_IDS, scrubPicker: false },
                { label: "Clinical Scrubs", ids: MEN_SCRUBS_IDS, scrubPicker: true },
              ];
              return (
                <div className="space-y-5">
                  {menCategories.map((cat) => {
                    const catPresets = MEN_STUDIO_PRESETS.filter((p) => cat.ids.includes(p.id));
                    return (
                      <div key={cat.label}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-medium text-foreground/70">{cat.label}</span>
                          <div className="flex gap-2">
                            <button
                              className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                              onClick={() => cat.ids.every((id) => selectedPresets.has(id)) ? deselectCategory(cat.ids) : selectCategory(cat.ids)}
                            >
                              {cat.ids.every((id) => selectedPresets.has(id)) ? "None" : "All"}
                            </button>
                          </div>
                        </div>
                        {cat.scrubPicker && (
                          <div className="flex items-center gap-3 mb-3 p-3 rounded-lg border border-border/30 bg-muted/10" onClick={(e) => e.stopPropagation()}>
                            <span className="text-xs text-muted-foreground whitespace-nowrap">Scrub colour</span>
                            <div className="relative flex-shrink-0">
                              <input
                                type="color"
                                value={menScrubColor}
                                onChange={(e) => setMenScrubColor(e.target.value)}
                                className="w-8 h-8 rounded cursor-pointer border border-border/40 bg-transparent p-0.5"
                                title="Pick scrub colour"
                              />
                            </div>
                            <input
                              type="text"
                              value={menScrubColor}
                              onChange={(e) => {
                                const v = e.target.value;
                                if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setMenScrubColor(v);
                              }}
                              maxLength={7}
                              className="w-24 text-xs font-mono bg-background border border-border/50 rounded px-2 py-1 focus:outline-none focus:border-violet-500/50 uppercase"
                              placeholder="#453761"
                            />
                            <div className="w-6 h-6 rounded-md border border-border/40 flex-shrink-0" style={{ backgroundColor: menScrubColor }} />
                          </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                          {catPresets.map((preset) => {
                            const isSelected = selectedPresets.has(preset.id);
                            return (
                              <div
                                key={preset.id}
                                className={`rounded-lg border p-3 cursor-pointer select-none transition-all ${
                                  isSelected
                                    ? "border-violet-500/70 bg-violet-500/10"
                                    : "border-border/30 hover:border-border/60 hover:bg-muted/20"
                                }`}
                                onClick={() => togglePreset(preset.id)}
                              >
                                <div className="flex items-start gap-2.5">
                                  <div className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                                    isSelected ? "bg-violet-500 border-violet-500" : "border-border/50"
                                  }`}>
                                    {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium leading-snug">{preset.name}</p>
                                    {preset.hasColour && (
                                      <div className="flex items-center gap-1.5 mt-1">
                                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-violet-500/30 text-violet-400">
                                          scrubs colour
                                        </Badge>
                                        <div className="w-3 h-3 rounded-sm border border-border/40 flex-shrink-0" style={{ backgroundColor: menScrubColor }} />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {/* Generate button */}
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <Button
                onClick={() => handleGenerate()}
                disabled={generating || selectedPresets.size === 0 || !sourcePhoto}
                className="bg-violet-600 hover:bg-violet-700 text-white"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {progressLabel}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate {selectedPresets.size > 0 ? selectedPresets.size : ""} Selected
                  </>
                )}
              </Button>
              {!sourcePhoto && (
                <p className="text-xs text-muted-foreground">Upload a reference photo to continue</p>
              )}
            </div>
          </div>

          {/* ── Results ── */}
          {cards.length > 0 && (
            <div className="border-t border-border/20 pt-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm">Results</h3>
                  {progressLabel && (
                    <Badge variant="outline" className={`text-xs ${allDone && failedCount === 0 ? "border-green-500/40 text-green-400" : allDone && failedCount > 0 ? "border-amber-500/40 text-amber-400" : "border-violet-500/40 text-violet-400"}`}>
                      {progressLabel}
                    </Badge>
                  )}
                </div>
                
              </div>

              {/* ── Bulk action banner ── */}
              {successCount >= 1 && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-violet-500/25 bg-violet-500/8 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-violet-300">
                      {successCount} image{successCount !== 1 ? "s" : ""} ready
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">Download them all at once or drop them straight into the media library.</p>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      onClick={handleDownloadAll}
                      disabled={downloadingAll}
                      className="bg-violet-600 hover:bg-violet-700 text-white h-9 text-xs font-medium"
                    >
                      {downloadingAll ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1.5" />}
                      Download All
                    </Button>
                    <ExportToCanvaButton
                      imageUrl={cards.find((c) => c.status === "success" && c.outputImageUrl)?.outputImageUrl}
                      name="AI Portrait"
                      label="Export to Canva"
                      variant="outline"
                      size="default"
                      className="h-9 border-violet-500/40"
                    />
                    <Button
                      onClick={handleSaveAllToLibrary}
                      disabled={savingAllToLibrary}
                      variant="outline"
                      className="border-violet-500/40 text-violet-300 hover:bg-violet-500/15 hover:text-violet-200 h-9 text-xs font-medium"
                    >
                      {savingAllToLibrary ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <BookImage className="w-3.5 h-3.5 mr-1.5" />}
                      Save All to Library
                    </Button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {cards.map((card) => {
                  const name = presetName(card.scenarioId);
                  return (
                    <div key={card.scenarioId} className="rounded-lg border border-border/30 overflow-hidden bg-muted/10 flex flex-col">
                      {/* Image area */}
                      <div className="aspect-square relative bg-muted/30 flex items-center justify-center">
                        {card.status === "success" && card.outputImageUrl ? (
                          <img src={card.outputImageUrl} alt={name} className="w-full h-full object-cover" />
                        ) : card.status === "generating" || card.status === "idle" ? (
                          <div className="flex flex-col items-center gap-2 text-muted-foreground/50">
                            <Loader2 className="w-6 h-6 animate-spin" />
                            <span className="text-[10px]">Generating…</span>
                          </div>
                        ) : card.status === "rate-limited" ? (
                          <div className="flex flex-col items-center gap-2 text-amber-400/70">
                            <Clock className="w-6 h-6" />
                            <span className="text-[10px]">Rate limited — waiting</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-red-400/70 px-3 text-center">
                            <AlertCircle className="w-6 h-6" />
                            <span className="text-[10px] leading-snug">{card.failureReason ?? "Generation failed"}</span>
                          </div>
                        )}
                      </div>

                      {/* Card footer */}
                      <div className="p-2 flex flex-col gap-1.5">
                        <p className="text-xs font-medium leading-snug truncate" title={name}>{name}</p>
                        {card.status === "success" && card.portraitId && (() => {
                          const pid = card.portraitId!;
                          const mj = motionJobMap[pid];
                          const isActive = mj && mj.status !== "done" && mj.status !== "failed";
                          return (
                            <>
                              <div className="flex gap-1 flex-wrap">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="flex-1 text-[10px] h-6 px-1"
                                  onClick={() => handleDownload(card)}
                                >
                                  <Download className="w-3 h-3 mr-1" />
                                  Download
                                </Button>
                                <ExportToCanvaButton
                                  imageUrl={card.outputImageUrl}
                                  name={presetName(card.scenarioId)}
                                  size="sm"
                                  className="flex-1 text-[10px] h-6 px-1"
                                  label="Canva"
                                />
                                <Popover
                                  open={savePopoverOpen === pid}
                                  onOpenChange={(o) => setSavePopoverOpen(o ? pid : null)}
                                >
                                  <PopoverTrigger asChild>
                                    <Button size="sm" variant="outline" className="flex-1 text-[10px] h-6 px-1">
                                      <BookImage className="w-3 h-3 mr-1" />
                                      Save
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-48 p-3 space-y-2">
                                    <p className="text-xs font-medium">Save to Approvals</p>
                                    <Button
                                      size="sm"
                                      className="w-full text-xs h-7"
                                      disabled={savingPortrait === pid}
                                      onClick={() => handleSave(card, true)}
                                    >
                                      {savingPortrait === pid ? <Loader2 className="w-3 h-3 animate-spin" /> : "With watermark"}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="w-full text-xs h-7"
                                      disabled={savingPortrait === pid}
                                      onClick={() => handleSave(card, false)}
                                    >
                                      Without watermark
                                    </Button>
                                  </PopoverContent>
                                </Popover>
                              </div>

                              {/* Motion reel section */}
                              <div className="pt-1 border-t border-border/20">
                                {mj?.status === "done" && mj.videoUrl ? (
                                  <div className="flex flex-col gap-1.5">
                                    <video
                                      src={mj.videoUrl}
                                      controls
                                      loop
                                      muted
                                      playsInline
                                      className="w-full rounded border border-border/30 bg-black"
                                    />
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        onClick={() => downloadReel(mj.videoUrl!)}
                                        className="flex-1 flex items-center justify-center gap-1 text-[10px] h-6 rounded border border-border/40 text-muted-foreground hover:text-foreground transition-colors"
                                      >
                                        <Download className="w-3 h-3" /> Download
                                      </button>
                                      {mj.libraryId ? (
                                        <span className="flex-1 text-[9px] text-green-500 flex items-center justify-center gap-0.5 shrink-0">
                                          <Check className="w-3 h-3" /> Saved
                                        </span>
                                      ) : (
                                        <button
                                          onClick={() => saveReelToLibrary(pid)}
                                          disabled={savingReel === pid}
                                          className="flex-1 flex items-center justify-center gap-1 text-[10px] h-6 rounded border border-green-500/40 text-green-400 hover:bg-green-950/30 transition-colors disabled:opacity-50"
                                        >
                                          {savingReel === pid ? <Loader2 className="w-3 h-3 animate-spin" /> : <BookImage className="w-3 h-3" />} Save to library
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ) : isActive ? (
                                  <div>
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="text-[10px] text-muted-foreground truncate">{mj.message}</span>
                                      <span className="text-[10px] text-muted-foreground ml-1 shrink-0">{Math.round(mj.progress * 100)}%</span>
                                    </div>
                                    <div className="h-1 rounded-full bg-muted/30 overflow-hidden">
                                      <div
                                        className="h-full bg-primary/70 transition-all duration-500 rounded-full"
                                        style={{ width: `${Math.round(mj.progress * 100)}%` }}
                                      />
                                    </div>
                                  </div>
                                ) : mj?.status === "failed" ? (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] text-red-400 truncate flex-1">{mj.error ?? "Failed"}</span>
                                    <button
                                      className="text-[10px] text-muted-foreground hover:text-foreground shrink-0"
                                      onClick={() => setMotionJobMap(prev => { const n = { ...prev }; delete n[pid]; return n; })}
                                    >
                                      Retry
                                    </button>
                                  </div>
                                ) : motionPickerOpen === pid ? (
                                  <div className="flex flex-col gap-1.5">
                                    <Select
                                      value={motionSelection[pid] ?? "cinematic-drift"}
                                      onValueChange={(v) => setMotionSelection(prev => ({ ...prev, [pid]: v }))}
                                    >
                                      <SelectTrigger className="h-6 text-[10px]">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {CAMERA_MOTION_OPTIONS.map(o => (
                                          <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    <div className="flex gap-1">
                                      <Button
                                        size="sm"
                                        className="flex-1 text-[10px] h-6 px-1"
                                        onClick={() => handleAnimate(card, motionSelection[pid] ?? "cinematic-drift")}
                                      >
                                        Generate
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="text-[10px] h-6 px-1"
                                        onClick={() => setMotionPickerOpen(null)}
                                      >
                                        Cancel
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="w-full text-[10px] h-6 px-1"
                                    onClick={() => setMotionPickerOpen(pid)}
                                  >
                                    <Film className="w-3 h-3 mr-1" /> Motion Reel
                                  </Button>
                                )}
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
