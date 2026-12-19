import { Link, useLocation } from "wouter";
import { usePresets } from "@/lib/use-presets";
import { NotesWorkspace } from "@/pages/notes";
import { WhatsAppChatBox } from "@/components/whatsapp-chat-box";
import { AnnualGate } from "@/components/annual-gate";
import { useEffect, useRef, useState } from "react";
import { Users, Image as ImageIcon, User, Grid, BookOpen, Film, Play, Palette, MessageSquareText, Library, CalendarDays, BarChart3, ShieldCheck, ImagePlus, Sparkles, Bot, Wand2, MessageSquare, ScrollText, Package, Inbox, UploadCloud, Layers, CalendarRange, TableProperties, Eye, Send, FileText, CalendarClock, Twitter, TrendingUp, Newspaper, Camera, Sun, ListChecks, AlertTriangle, Target, Activity, Gift, Smartphone, PenSquare, Megaphone, BookImage, Video, Clapperboard, Captions, Trophy, Rows3, RotateCw, Search, ClipboardCheck, Grid3x3, Mail, Star, Heart, CalendarCheck, PackageOpen, BatteryCharging } from "lucide-react";
import { Flower2, Crown, Gem, LogOut, TreePine, Scissors, LayoutTemplate, Flame, Ghost, Syringe } from "lucide-react";
import { AdventCalendarIcon } from "@/components/advent-icon";
import { MagazineIcon } from "@/components/magazine-icon";
import { PerfecterIcon } from "@/components/perfecter-icon";

// Cards hidden from the main hub (12 Nov 2026 tidy up). The pages still work by direct link.
// To bring a tool back, delete its name from this list.
const HIDDEN_TOOLS = new Set<string>([
"Halloween Posts",
"Content Generator",
"CSV Creator",
"Content Machine",
"Bulk Carousel Creator",
"Sample Showcase",
"Trial Bundle",
"Bundle Requests",
"NO 1 Body Sculpting",
"NO 1 Sections",
"Castle Clinic",
"Dr Kathryn Bell",
"Dr Lisa Academy",
"Clare Connolly",
"The Ryder Clinic",
]);

// Tools that only make sense for aesthetic clinics. The Very Vanessa hub (/vvhub) leaves these out; the Social Media Sister hub is unchanged.
const AESTHETICS_ONLY = new Set<string>([
"Castle Clinic","Dr Kathryn Bell","Dr Lisa Academy","Clare Connolly","The Ryder Clinic",
"NO 1 Body Sculpting","NO 1 BODY SCULPTING STATIC","NO 1 Sections",
"BASIC posts","Treatments","Unique","Empower","Men","Client treatments","Injector Reel Tracker","Universal","Equilibrium",
"Bundle Requests","Trial Bundle","10 Free Posts","10 Free Tracker","Free Sample","Sample Showcase",
"DECEMBER-NEW","DECEMBER-NEW Inbox","DECEMBER-NEW Order Form","December Bundle Inbox","December Bundle","Xmas Shoot Inbox","Xmas Shoot Page",
"Club Build","Members and Billing","Welcome Page","Member Portals","Invitation Page",
]);
const VV_ONLY = new Set<string>(["VVMG Hook Bank"]);
const VV_HIDDEN_TABS = ["clients", "club", "xmasshoot", "decbundle"];

const TOOLS = [
{
href: "/vvhooks",
group: "today",
icon: Megaphone,
name: "VVMG Hook Bank",
description: "126 hooks in my own voice: why I am so good at my job, feral, savage, whack and likeable. Tap one to copy it.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/reels-on-wheels",
group: "today",
icon: Clapperboard,
name: "Reels on Wheels",
description: "The take-with-you reel editor for your phone. Film or upload, drop the ums and pauses, pick a look with a word wall, add captions, sparkle and stickers, then write the caption and hashtags.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/studio",
group: "today",
icon: Wand2,
name: "Studio",
description: "Your own Canva. Pick the client, hooks and approved photos, drag every element about in the layer editor, try a leopard print background, remix, add finishes and metallics, then caption, schedule, share to story or turn it into a reel.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/yet-to-post",
group: "today",
icon: PackageOpen,
name: "Yet to post",
description: "Finished bundles waiting for you, one place per client: 16 posts with their stories and reels. Tweak the words, tick Approve, then schedule. Nothing goes out until you say so.",
color: "from-fuchsia-500/20 to-fuchsia-500/5",
border: "hover:border-fuchsia-500/50",
iconColor: "text-fuchsia-400",
},
{
href: "https://stories-that-sell-beta.up.railway.app",
group: "today",
icon: Smartphone,
name: "Stories That Sell",
description: "Upload your images and it comes up with the Stories: 3 frames in a row, one sequence a day. Pick the client, tweak the words and schedule.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
external: true,
},
{
href: "/daily-focus",
group: "today",
icon: Target,
name: "Daily Focus",
description: "Your 12 for today: 2 personal, 10 client, picked live by who has gone quiet. Plus a reminders panel for renewals, invoicing and one-off flags.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/post-plan",
group: "today",
icon: CalendarClock,
name: "Post Plan",
description: "Pick a client and see what to post, which day and time to post it, what you need ready and why it should work, drawn from their own Instagram numbers.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/four-weeks",
group: "today",
icon: BatteryCharging,
name: "4 Weeks",
description: "Pick a client and watch four battery bars fill as Monday, Wednesday, Friday and Sunday content get scheduled. When all four are full, it tells you the date the work is complete until.",
color: "from-emerald-500/20 to-emerald-500/5",
border: "hover:border-emerald-500/50",
iconColor: "text-emerald-400",
},
{
href: "/today",
group: "today",
icon: Sun,
name: "Today",
description: "What's going out today, for every client, with live posting status pulled straight from the scheduler.",
color: "from-yellow-500/20 to-yellow-500/5",
border: "hover:border-yellow-500/50",
iconColor: "text-yellow-400",
},
{
href: "/inbox",
group: "today",
icon: Inbox,
name: "Client Inbox",
description: "Every Instagram comment and DM across all your clients in one place. Reply from here, see an unread count per client, and get pinged on your phone and by email when something new lands.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/chase",
group: "today",
icon: Send,
name: "Chase",
description: "One button per thing you need from a client: their form, treatments, font, photos, an invoice nudge. It opens WhatsApp with the message already typed and you press send. Numbers are saved once, private to you.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/google-analytics",
group: "today",
icon: BarChart3,
name: "Google Analytics",
description: "Send a client one private link, and see their website visitors and what people search on Google to find them. Read only, private to you.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/google-reviews",
group: "today",
icon: Star,
name: "Google Reviews",
description: "Link each client to their Google listing, then see their star rating, review count and latest reviews in one place. Private to you.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/follower-pipeline",
group: "today",
icon: Users,
name: "Follower Pipeline",
description: "Pick an account, import its followers and following, then tick each person off as patient, family, friend, staff and more. Private to you, never on a client page.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/comments",
group: "today",
icon: MessageSquare,
name: "Comments",
description: "Every Instagram comment waiting for you, from every connected account in one list. Reply, mark done, or jump to Instagram to like it.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/client-chat",
group: "today",
icon: MessageSquare,
name: "Client Chat",
description: "Every message and request your clients send from their portal, saved in one place. Reply, and tick requests off as new, in progress or done.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/scheduler",
group: "admin",
icon: CalendarClock,
name: "Posting Scheduler",
description: "See everything queued, published or failed across every client. Retry, cancel, reschedule, or drag posts to a new date in the preview feed.",
color: "from-blue-500/20 to-blue-500/5",
border: "hover:border-blue-500/50",
iconColor: "text-blue-400",
},
{
href: "/catch-up",
group: "today",
icon: AlertTriangle,
name: "Catch-Up Plan",
description: "Live, not a snapshot: pulls straight from the scheduler and Meta connections every time you open it. Fires to sort today, clients with no post ever, and accounts that still aren't connected. Tick each one off as you clear it.",
color: "from-red-500/20 to-red-500/5",
border: "hover:border-red-500/50",
iconColor: "text-red-400",
},
{
href: "/health-check",
group: "today",
icon: Activity,
name: "Health Check",
description: "Live check of every client’s Instagram and Facebook connection, plus their last successful and failed post, so you can catch a dropped connection before a client does.",
color: "from-teal-500/20 to-teal-500/5",
border: "hover:border-teal-500/50",
iconColor: "text-teal-400",
},
{
href: "/homework",
group: "today",
icon: MessageSquareText,
name: "Homework",
description: "Set a weekly set of three questions for every client to answer in their portal. Their replies land here, ready to be turned straight into content.",
color: "from-fuchsia-500/20 to-fuchsia-500/5",
border: "hover:border-fuchsia-500/50",
iconColor: "text-fuchsia-400",
},
{
href: "/reel-progress",
group: "today",
icon: Clapperboard,
name: "100 Reels Progress",
description: "See how far every client has got through their 100 reel checklist, so you know who needs a nudge and who is smashing it.",
color: "from-violet-500/20 to-violet-500/5",
border: "hover:border-violet-500/50",
iconColor: "text-violet-400",
},
{
href: "/reel-captioning",
group: "today",
icon: Captions,
name: "Reel Captions",
description: "Turn a client's raw uploaded reel into a captioned one — transcribe, edit the text, and burn it on in their chosen font and colours.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/reels-challenge-admin",
group: "today",
icon: Trophy,
name: "Reels Challenge",
description: "See who's smashing the 30 reel ideas and who needs a nudge, with a full leaderboard across every client.",
color: "from-yellow-500/20 to-yellow-500/5",
border: "hover:border-yellow-500/50",
iconColor: "text-yellow-400",
},
{
href: "/bonus-content",
group: "today",
icon: Gift,
name: "Bonus Content",
description: "Drop images, videos and notes into a specific client's own space, ready for them to see and use whenever they check their portal.",
color: "from-amber-500/20 to-amber-500/5",
border: "hover:border-amber-500/50",
iconColor: "text-amber-400",
},
{
href: "/client-portal-view",
group: "today",
icon: Smartphone,
name: "Client Portal",
description: "Pick a client and see their portal exactly as they see it, posts, homework and bonus content included.",
color: "from-violet-500/20 to-violet-500/5",
border: "hover:border-violet-500/50",
iconColor: "text-violet-400",
},
{
href: "/font-lab",
group: "content",
icon: Sparkles,
name: "Font Lab",
description: "Every font she owns in one place. Pick the title font, space it wide and choose the occasional curly letters. The Ryder titles use whatever is saved here.",
color: "from-emerald-400/20 to-emerald-400/5",
border: "hover:border-emerald-300/50",
iconColor: "text-emerald-300",
},
{
href: "/castle",
group: "content",
icon: Sparkles,
name: "Castle Clinic",
description: "Her dental page: 16 sections of 6 posts, root canal, Invisalign, bonding, children, ADHD, myths, GLP-1, whitening and about us. Hatcher with a curly first letter, photo first, names cross out once scheduled.",
color: "from-sky-300/20 to-sky-300/5",
border: "hover:border-sky-200/50",
iconColor: "text-sky-200",
},
{
href: "/kathryn",
group: "content",
icon: Sparkles,
name: "Dr Kathryn Bell",
description: "Her dental page, a copy of Castle Clinic: 16 sections of 6 posts, Hatcher with a curly first letter, photo first, names cross out once scheduled.",
color: "from-teal-300/20 to-teal-300/5",
border: "hover:border-teal-200/50",
iconColor: "text-teal-200",
},
{
href: "/lisa",
group: "content",
icon: Sparkles,
name: "Dr Lisa Academy",
description: "Her academy page: aesthetics training with Dr Lisa. Photo first with a white, black or metallic gold wash, Font Lab title, preloaded post names that cross out once scheduled.",
color: "from-amber-300/20 to-amber-300/5",
border: "hover:border-amber-200/50",
iconColor: "text-amber-200",
},
{
href: "/universal",
group: "content",
icon: Sparkles,
name: "Universal",
description: "Every non prescription treatment, six slide posts each, for any client. Fixed luxury photos, Blue Mirage headline, Montserrat subtitle, gradient and text colour pickers, captions in the client's own voice.",
color: "from-rose-300/20 to-rose-300/5",
border: "hover:border-rose-200/50",
iconColor: "text-rose-200",
},
{
href: "/clare",
group: "content",
icon: Sparkles,
name: "Clare Connolly",
description: "Her own page, a copy of the Ryder and Castle pages in black and gold: a tab for each treatment she does plus Keeping fit over 40 and GLP1 volume loss, 6 posts each. Honest, realistic voice, Wakefield hashtags, names cross out once scheduled.",
color: "from-amber-400/20 to-amber-400/5",
border: "hover:border-amber-300/50",
iconColor: "text-amber-300",
},
{
href: "/ryder",
group: "content",
icon: Sparkles,
name: "The Ryder Clinic",
description: "Her own page: doctor led, photo first with a soft white wash. Preloaded post names that cross out once scheduled, very professional voice, no jokes, no prices.",
color: "from-slate-300/20 to-slate-300/5",
border: "hover:border-slate-200/50",
iconColor: "text-slate-200",
},
{
href: "/no1",
group: "content",
icon: Sparkles,
name: "NO 1 Body Sculpting",
description: "Her own page: 44 carousel types for NO 1 Body Sculpting, Birmingham. Hatcher on the front slide, Merriweather inside, her photos, her voice, no prices.",
color: "from-zinc-400/20 to-zinc-400/5",
border: "hover:border-zinc-300/50",
iconColor: "text-zinc-300",
},
{
href: "/no1statics",
group: "content",
icon: Sparkles,
name: "NO 1 BODY SCULPTING STATIC",
description: "Her static page: single image posts in 19 sections for NO 1 Body Sculpting, six per treatment and topic plus all the Unique templates. Hatcher headline, her photos, one tap to schedule, one post a night.",
color: "from-zinc-400/20 to-zinc-400/5",
border: "hover:border-zinc-300/50",
iconColor: "text-zinc-300",
},
{
href: "/no1sections",
group: "content",
icon: Sparkles,
name: "NO 1 Sections",
description: "Her sections page, a copy of Castle Clinic: 18 sections of 6 posts, every treatment plus volume loss, weight loss, menopause, tweets and about her. Friendly voice, Birmingham hashtags, one post every 2 days, names cross out once scheduled.",
color: "from-zinc-400/20 to-zinc-400/5",
border: "hover:border-zinc-300/50",
iconColor: "text-zinc-300",
},
{
href: "/nail-salons",
group: "content",
icon: Sparkles,
name: "Nail Salons",
description: "One week for a nail tech: a personal post, a nail facts post, a before and after template, an availability post and a Sunday tweet, written in her own voice with a reply word and 5 area hashtags.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/basic-posts",
group: "content",
icon: LayoutTemplate,
name: "BASIC posts",
description: "The trust carousel every client gets, one every other Wednesday. Pick a cover, the next two slides are full bleed approved photos with words that carry on from the cover, plus a caption and a question to get people talking.",
color: "from-sky-500/20 to-sky-500/5",
border: "hover:border-sky-500/50",
iconColor: "text-sky-400",
},
{
href: "/treatments",
group: "content",
icon: Syringe,
name: "Treatments",
description: "Ten Possible Side Effects May Include treatment carousels, five slides each, one every other Wednesday. Your wording on the cover, four full bleed photo slides with words that carry on, plus a caption and a question.",
color: "from-rose-500/20 to-rose-500/5",
border: "hover:border-rose-500/50",
iconColor: "text-rose-400",
},
{
href: "/unique",
group: "content",
icon: Sparkles,
name: "Unique",
description: "23 one of a kind covers: wanted posters, recall notices, penalty notices, red flag checklists and more. Three slides each, floating through the month. Your wording on the cover, two full bleed photo slides, a caption and a question.",
color: "from-amber-500/20 to-amber-500/5",
border: "hover:border-amber-500/50",
iconColor: "text-amber-400",
},
{
href: "/month-planner",
group: "content",
icon: CalendarRange,
name: "Month",
description: "Choose a client and a calendar month and get the 20 post plan laid out with a prompt for each one: seasonal, Unique, Friday educational, BASIC and Treatment. Tick each one off as you schedule it.",
color: "from-violet-500/20 to-violet-500/5",
border: "hover:border-violet-500/50",
iconColor: "text-violet-400",
},
{
href: "/empower",
group: "content",
icon: Crown,
name: "Empower",
description: "Thirty static posts for women who have had enough of being quiet about midlife. Pick a client, plan them all or add one, change the words and the colours, and give any colour a metallic foil finish. Photos come from the approved ones.",
color: "from-amber-500/20 to-amber-500/5",
border: "hover:border-amber-500/50",
iconColor: "text-amber-400",
},
{
href: "/client-treatments",
group: "admin",
icon: Gem,
name: "Client treatments",
description: "One link for every client. They type their business name, tick every treatment they offer, and it is kept so every tool knows what that client does. Copy the link and see who has filled it in.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/lux",
group: "content",
icon: Gem,
name: "LUX",
description: "Ten quiet, elegant covers about noticing, confidence and the honest consultation, each opening its own carousel with two full photo slides after it. Choose a client and all ten are made for you, with fresh words, your colours, a metallic foil option and approved photos. Scheduled every Tuesday at 8pm.",
color: "from-stone-400/20 to-stone-400/5",
border: "hover:border-stone-400/50",
iconColor: "text-stone-300",
},
{
href: "/mens",
group: "content",
icon: Users,
name: "Men",
description: "The men's carousels, exactly as designed with the photos of the man. Pick a client, I write the caption in their voice, and it schedules every 20 days from the next Saturday.",
color: "from-orange-500/20 to-orange-500/5",
border: "hover:border-orange-500/50",
iconColor: "text-orange-400",
},
{
href: "/hairdressers",
group: "content",
icon: Scissors,
name: "Hairdressers",
description: "One week for a hairdresser: a personal post, a hair facts post, a before and after template, an availability post and a Sunday tweet, written in their own voice with a reply word and 5 area hashtags.",
color: "from-amber-500/20 to-amber-500/5",
border: "hover:border-amber-500/50",
iconColor: "text-amber-400",
},
{
href: "/ninety-days",
group: "content",
icon: CalendarRange,
name: "90 Days",
description: "Pick a client and fill 13 weeks of Monday, Wednesday, Friday and Sunday content, one battery per day. When all four are full, it tells you the date the 90 days are sorted until.",
color: "from-emerald-500/20 to-emerald-500/5",
border: "hover:border-emerald-500/50",
iconColor: "text-emerald-400",
},
{
href: "/vouchers",
group: "content",
icon: Gift,
name: "Vouchers",
description: "Gift voucher posts for any client with a 3D satin bow you can recolour and a floating text box. Pick one of your 30 hooks, make a 1080 x 1440 post, or send the same hook as a 3 story sequence and schedule it.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/halloween-posts",
group: "content",
icon: Ghost,
name: "Halloween Posts",
description: "Ten Things Scarier Than Halloween image posts from your Canva designs. Drop in photos, change any colour, word or font, write the captions and schedule them up to 31 October.",
color: "from-red-600/20 to-slate-500/5",
border: "hover:border-red-500/50",
iconColor: "text-red-400",
},
{
href: "/december-new",
group: "content",
icon: Flame,
name: "DECEMBER-NEW",
description: "Twenty ready written Christmas carousels with captions. Pick a client and they open in that clinic's colours, logo and area, ready to schedule.",
color: "from-pink-500/20 to-slate-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/november-posts",
group: "content",
icon: Flame,
name: "November Posts",
description: "Ten November image posts from your Canva designs. Drop in photos, change any colour, word or font, write the captions and schedule them across November.",
color: "from-orange-500/20 to-slate-500/5",
border: "hover:border-orange-500/50",
iconColor: "text-orange-400",
},
{
href: "/blog",
group: "content",
icon: PenSquare,
name: "Blog",
description: "Post images and text to the public blog and to every client portal, all in one go.",
color: "from-cyan-500/20 to-cyan-500/5",
border: "hover:border-cyan-500/50",
iconColor: "text-cyan-400",
},
{
href: "/broadcasts",
group: "content",
icon: Megaphone,
name: "Broadcasts",
description: "Send a ready-made post from the content library to every connected client, branded automatically.",
color: "from-orange-500/20 to-orange-500/5",
border: "hover:border-orange-500/50",
iconColor: "text-orange-400",
},
    {
href: "/magazine",
group: "content",
icon: MagazineIcon,
name: "Magazine Flip",
description: "Add a front cover, page two, page three and a call to action. The pages turn one by one in a 10 second 1080 x 1440 MP4.",
color: "from-fuchsia-500/20 to-fuchsia-500/5",
border: "hover:border-fuchsia-500/50",
iconColor: "text-fuchsia-400",
},
    { href: "/magazinemaker", group: "content", icon: MagazineIcon, name: "Magazine Maker", description: "Add 6 photos and 3 topics and get a finished front cover, two inside pages and a call to action, written in your voice and ready for Magazine Flip.", color: "from-fuchsia-500/20 to-fuchsia-500/5", border: "hover:border-fuchsia-500/50", iconColor: "text-fuchsia-400" },
    { href: "/magazinepost", group: "content", icon: MagazineIcon, name: "Magazine Post", description: "Add 5 to 10 photos and a treatment. The treatment becomes the cover title, then a page of fun facts, a This is for you if page and a Helps most with page, and the last page asks people to comment your reply word. Schedule it straight to a client.", color: "from-fuchsia-500/20 to-fuchsia-500/5", border: "hover:border-fuchsia-500/50", iconColor: "text-fuchsia-400" },
    { href: "/monthstart", group: "content", icon: MagazineIcon, name: "Month Start", description: "Turn a newsletter issue into a 5 page magazine. Download the pages as carousel images or as a page turn MP4.", color: "from-amber-500/20 to-amber-500/5", border: "hover:border-amber-500/50", iconColor: "text-amber-400" },
    {
href: "/adventcalendar",
group: "content",
icon: AdventCalendarIcon,
name: "Advent Calendar Door",
description: "Add a closed door and the picture behind it. Choose a door swing or a page turn and get a 5 second 1080 x 1440 MP4.",
color: "from-red-500/20 to-red-500/5",
border: "hover:border-red-500/50",
iconColor: "text-red-400",
},
{
href: "/veo-video",
group: "content",
icon: Video,
name: "AI Video Generator",
description: "Describe a video and generate it from scratch with Veo, then broadcast it straight out to every client.",
color: "from-red-500/20 to-red-500/5",
border: "hover:border-red-500/50",
iconColor: "text-red-400",
},
{
href: "/reports",
group: "admin",
icon: FileText,
name: "Monthly Report",
description: "Top posts, Instagram enquiries, followers and engagement rate for a client, month by month.",
color: "from-emerald-500/20 to-emerald-500/5",
border: "hover:border-emerald-500/50",
iconColor: "text-emerald-400",
},
{
href: "/social-wrapped",
group: "admin",
icon: Sparkles,
name: "Social Wrapped",
description: "Turn a client’s results since they joined into a six-scene, black and metallic-gold Reel with original funky instrumental music.",
color: "from-amber-300/20 to-amber-500/5",
border: "hover:border-amber-300/50",
iconColor: "text-amber-300",
},
{
href: "/checklist",
group: "today",
icon: ListChecks,
name: "Client Checklist",
description: "One ongoing row per client. Hex colours, images, carousels, quotes, before and afters, footnote and logo, connected accounts. Always a live snapshot before your next 90-day batch.",
color: "from-emerald-500/20 to-emerald-500/5",
border: "hover:border-emerald-500/50",
iconColor: "text-emerald-400",
},
{
href: "/analytics",
group: "admin",
icon: BarChart3,
name: "Analytics",
description: "Track what you have created, per client and over time.",
color: "from-emerald-500/20 to-emerald-500/5",
border: "hover:border-emerald-500/50",
iconColor: "text-emerald-400",
},
{
href: "/calendar",
group: "admin",
icon: CalendarDays,
name: "Calendar",
description: "Plan the month ahead. Drag, drop and reschedule with ease.",
color: "from-orange-500/20 to-orange-500/5",
border: "hover:border-orange-500/50",
iconColor: "text-orange-400",
},
{
href: "/approval",
group: "today",
icon: ShieldCheck,
name: "Approvals",
description: "Share a link so clients can approve or flag images before posting.",
color: "from-red-500/20 to-red-500/5",
border: "hover:border-red-500/50",
iconColor: "text-red-400",
},
{
href: "/presets",
group: "admin",
icon: Palette,
name: "Presets",
description: "Save and load client brand colours, fonts, logos and style settings.",
color: "from-indigo-500/20 to-indigo-500/5",
border: "hover:border-indigo-500/50",
iconColor: "text-indigo-400",
},
{
href: "/brand",
group: "admin",
icon: Wand2,
name: "Brand Settings",
description: "Set your default logo, colours and fonts. Applied automatically when you open any generator.",
color: "from-[#E91976]/20 to-[#E91976]/5",
border: "hover:border-[#E91976]/50",
iconColor: "text-[#E91976]",
},
{
href: "/library",
group: "admin",
icon: Library,
name: "Library",
description: "Browse and manage all your saved content in one place.",
color: "from-lime-500/20 to-lime-500/5",
border: "hover:border-lime-500/50",
iconColor: "text-lime-400",
},
{
href: "/preview",
group: "today",
icon: Eye,
name: "Client Content Preview",
description: "Share a public preview link with each client so they can see their upcoming scheduled posts, as an Instagram grid or calendar view.",
color: "from-emerald-500/20 to-emerald-500/5",
border: "hover:border-emerald-500/50",
iconColor: "text-emerald-400",
},
{
href: "/approval-bundles",
group: "today",
icon: Send,
name: "Client Approvals",
description: "Send carousels to clients for approval via a shareable link. They review, approve or reject each one, and approved posts queue automatically.",
color: "from-green-500/20 to-green-500/5",
border: "hover:border-green-500/50",
iconColor: "text-green-400",
},
{
href: "/photo-review",
group: "today",
icon: ShieldCheck,
name: "Photo Review",
description: "Go through every client's photos and approve or reject each one. A rejected photo leaves their bank straight away.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/client-reviews",
group: "admin",
icon: Star,
name: "Client Reviews",
description: "Every review clients leave on /reviews, with averages, downloadable review cards and a wall of love for the ones you approve.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/wall",
group: "admin",
icon: Heart,
name: "Wall of Love",
description: "Your public wall of approved reviews, live at thecybersuite.com/wall and ready to share with prospects.",
color: "from-rose-500/20 to-rose-500/5",
border: "hover:border-rose-500/50",
iconColor: "text-rose-400",
external: true,
},
{
href: "/bundle-requests",
group: "admin",
icon: Inbox,
name: "Bundle Requests",
description: "Review inbound trial bundle requests from /trialbundle. Generate or decline each one.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/bundle-builder",
group: "admin",
icon: Package,
name: "Trial Bundle",
description: "Generate a full content preview bundle to share with a new clinic prospect. One link, four formats.",
color: "from-yellow-500/20 to-yellow-500/5",
border: "hover:border-yellow-500/50",
iconColor: "text-yellow-400",
},
{
href: "/news",
group: "admin",
icon: Newspaper,
name: "News & Updates",
description: "Post news and updates on a client's behalf. Shows straight away on their content preview page.",
color: "from-indigo-500/20 to-indigo-500/5",
border: "hover:border-indigo-500/50",
iconColor: "text-indigo-400",
},
{
href: "/resources",
group: "admin",
icon: FileText,
name: "Resource Library",
description: "Upload PDFs, cheat sheets and guides once. Every client sees them straight in their portal.",
color: "from-blue-500/20 to-blue-500/5",
border: "hover:border-blue-500/50",
iconColor: "text-blue-400",
},
{
href: "/revenue-ideas",
group: "admin",
icon: TrendingUp,
name: "Revenue Ideas",
description: "Generate, review and approve fresh revenue ideas per client, with a history of everything approved.",
color: "from-emerald-500/20 to-emerald-500/5",
border: "hover:border-emerald-500/50",
iconColor: "text-emerald-400",
},
{
href: "/upload-schedule",
group: "content",
icon: UploadCloud,
name: "Upload & Schedule",
description: "Upload images made in Canva or anywhere else. Write or generate a caption, pick a time, and queue it.",
color: "from-green-500/20 to-green-500/5",
border: "hover:border-green-500/50",
iconColor: "text-green-400",
},
{
href: "/dm-automations",
group: "admin",
icon: Bot,
name: "DM Responder",
description: "Auto-reply to Instagram DMs that match a keyword. Set it once, let it run.",
color: "from-cyan-500/20 to-cyan-500/5",
border: "hover:border-cyan-500/50",
iconColor: "text-cyan-400",
},
{
href: "/dm-prompts",
group: "admin",
icon: MessageSquare,
name: "DM Prompts",
description: "Generate human-sounding DM templates for new followers, enquiries, check-ins, and more.",
color: "from-rose-500/20 to-rose-500/5",
border: "hover:border-rose-500/50",
iconColor: "text-rose-400",
},
{
href: "/intake",
group: "content",
icon: Wand2,
name: "Content Machine",
description: "Upload a client intake form, pick a batch size, and generate a month of ready-to-post captions.",
color: "from-yellow-500/20 to-yellow-500/5",
border: "hover:border-yellow-500/50",
iconColor: "text-yellow-400",
},
{
href: "/reel-scripts",
group: "content",
icon: ScrollText,
name: "Reel Scripts",
description: "Write a reel script with a hook, talking points, and a call to action — ready to speak on camera.",
color: "from-orange-500/20 to-orange-500/5",
border: "hover:border-orange-500/50",
iconColor: "text-orange-400",
},  {
    href: "/engaging-reels",
    group: "content",
    icon: Rows3,
    name: "Engaging Reels",
    description: "Bulk-upload silent B-roll clips with a CSV of three sentences each. The AI sorts hook, second hook and CTA, burns the text onto the video, and writes the caption.",
    color: "from-fuchsia-500/20 to-fuchsia-500/5",
    border: "hover:border-fuchsia-500/50",
    iconColor: "text-fuchsia-400",
  },
{
href: "/content-generator",
group: "content",
icon: Wand2,
name: "Content Generator",
description: "Enter clinician details, pick a tone, and generate carousel CSVs ready for the builder.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/csv-creator",
group: "content",
icon: FileText,
name: "CSV Creator",
description: "Type in an area, a client's website and what you want, and it writes a 4-slide carousel CSV ready for the builder.",
color: "from-teal-500/20 to-teal-500/5",
border: "hover:border-teal-500/50",
iconColor: "text-teal-400",
},
{
href: "/injectorreels",
group: "content",
icon: Clapperboard,
name: "Injector Reel Tracker",
description: "239 patient-facing reel hooks and 60 second scripts for injectors, with a tick list for filmed and posted.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/slideshow",
group: "content",
icon: ImageIcon,
name: "Slideshow",
description: "Upload photos, add a gradient and your own fonts, write the caption from a short brief, then schedule the post and the story.",
color: "from-amber-500/20 to-amber-500/5",
border: "hover:border-amber-500/50",
iconColor: "text-amber-400",
},
{
href: "/perfect",
group: "content",
icon: PerfecterIcon,
name: "Photo Perfecter",
description: "Upload your clinic photos and get them back looking professionally done: clean backgrounds, no wall lines, richer colour. Then send them on to Stylish, Client Stylish, Tweet Maker or Magazine Style, or download the lot.",
color: "from-rose-500/20 to-rose-500/5",
border: "hover:border-rose-500/50",
iconColor: "text-rose-400",
},
{
href: "/tweet-maker",
group: "content",
icon: Twitter,
name: "Tweet Maker",
description: "Draft and format posts for X/Twitter, in the client's voice, ready to copy or schedule.",
color: "from-sky-500/20 to-sky-500/5",
border: "hover:border-sky-500/50",
iconColor: "text-sky-400",
},
{
href: "/submissions",
group: "admin",
icon: Inbox,
name: "Before & After Inbox",
description: "Clinics upload their before and after photos and a short story straight to you.",
color: "from-teal-500/20 to-teal-500/5",
border: "hover:border-teal-500/50",
iconColor: "text-teal-400",
},
{
href: "/newsletter-maker",
group: "content",
icon: Mail,
name: "Newsletter Maker",
description: "Pick a clinic, give it five topics and a photo, and it writes the monthly patient newsletter in their voice. Compliance checked, with a PDF and an email version to download.",
color: "from-rose-500/20 to-rose-500/5",
border: "hover:border-rose-500/50",
iconColor: "text-rose-400",
},
{
href: "/banner-tool",
group: "carousel",
icon: Grid3x3,
name: "Banner Tool",
description: "Upload one image and it cuts perfectly into 3 tiles at 1080 x 1440, with the right posting order marked so the grid reads as one seamless banner.",
color: "from-cyan-500/20 to-cyan-500/5",
border: "hover:border-cyan-500/50",
iconColor: "text-cyan-400",
},
{
href: "/seamless-bulk",
group: "carousel",
icon: Layers,
name: "Seamless Carousels",
description: "Drop wide strips, pick 2 to 5 slides, and it cuts them into seamless slides ready to schedule.",
color: "from-fuchsia-500/20 to-fuchsia-500/5",
border: "hover:border-fuchsia-500/50",
iconColor: "text-fuchsia-400",
},
{
href: "/seamless-carousel",
group: "carousel",
icon: Grid,
name: "Seamless Caro Builder",
description: "Pick a client's backgrounds, add their approved photos, drag each into place, and composite a whole batch of seamless carousels in one go.",
color: "from-amber-500/20 to-amber-500/5",
border: "hover:border-amber-500/50",
iconColor: "text-amber-400",
},
{
href: "/background-builder",
group: "carousel",
icon: Palette,
name: "Background Builder",
description: "Describe a background in your own words and it generates one sized for Seamless Carousels, ready to download, add to Canva, or send straight to a client.",
color: "from-amber-500/20 to-amber-500/5",
border: "hover:border-amber-500/50",
iconColor: "text-amber-400",
},
{
href: "/highlight-covers",
group: "carousel",
icon: BookImage,
name: "Highlight Cover Maker",
description: "Pick a client, confirm their brand colours, list out the highlight names, and get a matching set of Instagram highlight covers back with the right icon on each one automatically.",
color: "from-amber-500/20 to-amber-500/5",
border: "hover:border-amber-500/50",
iconColor: "text-amber-400",
},
{
href: "/selfie-carousels",
group: "carousel",
icon: Camera,
name: "Selfie to Carousels",
description: "One make-up-free selfie in, twelve AI photoshoot images out, each composited into its own carousel ready to caption and schedule.",
color: "from-violet-500/20 to-violet-500/5",
border: "hover:border-violet-500/50",
iconColor: "text-violet-400",
},
{
href: "/single-image",
group: "carousel",
icon: ImagePlus,
name: "Single Image",
description: "One photo, one message. Quick single-post with text overlay.",
color: "from-violet-500/20 to-violet-500/5",
border: "hover:border-violet-500/50",
iconColor: "text-violet-400",
},
{
href: "/showcase-builder",
group: "content",
icon: Play,
name: "Sample Showcase",
description: "Build a 6-carousel showcase for a prospect. Auto-plays, ends on their grid, one link to send.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/stylish",
group: "carousel",
icon: Palette,
name: "Stylish",
description: "Full bleed photo carousels in bulk. Upload photos and a CSV, pick your fonts and colours, write the captions, then download or schedule.",
color: "from-sky-500/20 to-sky-500/5",
border: "hover:border-sky-500/50",
iconColor: "text-sky-400",
},
{
href: "/getting-to-know-you",
group: "carousel",
icon: Sparkles,
name: "Getting to know you",
description: "A guide photo and a set of questions for each client, saved so every shoot, cover, story and caption sounds like them.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/client-stylish",
group: "carousel",
icon: Palette,
name: "Client Stylish",
description: "One click for a whole client pack. Give me the website, a photo, 3 treatments and a style, and I make the 16 photos and the 16 row CSV, then load them into Stylish.",
color: "from-sky-500/20 to-sky-500/5",
border: "hover:border-sky-500/50",
iconColor: "text-sky-400",
},
{
href: "/bulk-carousel",
group: "carousel",
icon: Layers,
name: "Bulk Carousel Creator",
description: "Upload a CSV and image folder. Renders branded 4-slide carousels for every row and exports a master ZIP or sends direct to the scheduler.",
color: "from-cyan-500/20 to-cyan-500/5",
border: "hover:border-cyan-500/50",
iconColor: "text-cyan-400",
},
  {
    href: "/editorial-posts",
    group: "carousel",
    icon: Rows3,
    name: "Editorial Posts",
    description: "Upload 12 photos and one CSV. Renders branded 3-slide editorial carousels, one photo reused across all three slides, with a font and colour picker per slide.",
    color: "from-cyan-500/20 to-cyan-500/5",
    border: "hover:border-cyan-500/50",
    iconColor: "text-cyan-400",
  },
{
href: "/animated-carousels",
group: "carousel",
icon: Film,
name: "Animated Carousels",
description: "Upload your finished MP4 animated carousels, add captions, and schedule them in bulk. They post to Instagram as Reels.",
color: "from-fuchsia-500/20 to-fuchsia-500/5",
border: "hover:border-fuchsia-500/50",
iconColor: "text-fuchsia-400",
},
{
href: "/about-me-studio",
group: "content",
icon: User,
name: "About Me Studio",
description: "Upload a photo, it removes the background over a blurred version and lays your title, phrases and teaser on top.",
color: "from-rose-500/20 to-rose-500/5",
border: "hover:border-rose-500/50",
iconColor: "text-rose-400",
},
{
href: "/personal-page",
group: "content",
icon: User,
name: "Personal Page",
description: "Build a stand-alone about-me post: a photo up top, hand-picked sections like values and treatments, signed off with love from the client.",
color: "from-rose-500/20 to-rose-500/5",
border: "hover:border-rose-500/50",
iconColor: "text-rose-400",
},
{
href: "/before-after",
group: "content",
icon: ImagePlus,
name: "Before & After Maker",
description: "Upload a before and after, pick a template, add the story and post it.",
color: "from-rose-500/20 to-rose-500/5",
border: "hover:border-rose-500/50",
iconColor: "text-rose-400",
},
{
href: "/quotes",
group: "content",
icon: MessageSquareText,
name: "Quote Maker",
description: "Drop in a CSV of quotes and get bold, bright quote cards in your colours.",
color: "from-amber-500/20 to-amber-500/5",
border: "hover:border-amber-500/50",
iconColor: "text-amber-400",
},
{
href: "/meme",
group: "content",
icon: Sparkles,
name: "Meme Maker",
description: "Five feral quotes from one topic, your photo, a caption and a schedule slot.",
color: "from-fuchsia-500/20 to-fuchsia-500/5",
border: "hover:border-fuchsia-500/50",
iconColor: "text-fuchsia-400",
},
{
href: "/stories",
group: "content",
icon: BookOpen,
name: "Stories",
description: "Create Instagram Story engagement posts with questions and custom designs.",
color: "from-sky-500/20 to-sky-500/5",
border: "hover:border-sky-500/50",
iconColor: "text-sky-400",
},
{
href: "/bulk-stories",
group: "content",
icon: CalendarRange,
name: "Bulk Story Scheduler",
description: "Upload a CSV of story questions and a set of images. Queues a full month of story posts with polls, quizzes, or question boxes in one go.",
color: "from-violet-500/20 to-violet-500/5",
border: "hover:border-violet-500/50",
iconColor: "text-violet-400",
},
{
href: "/reels",
group: "carousel",
icon: Film,
name: "Reels",
description: "Generate short-form video content with animated text overlays.",
color: "from-teal-500/20 to-teal-500/5",
border: "hover:border-teal-500/50",
iconColor: "text-teal-400",
},
{
href: "/video-overlay",
group: "carousel",
icon: Play,
name: "Video Overlay",
description: "Add branded text and logo overlays to existing video clips.",
color: "from-cyan-500/20 to-cyan-500/5",
border: "hover:border-cyan-500/50",
iconColor: "text-cyan-400",
},
{
href: "/ai-portrait-studio",
group: "content",
icon: Sparkles,
name: "AI Portrait Studio",
description: "Upload a reference photo and generate fresh AI portraits in multiple scenarios.",
color: "from-purple-500/20 to-purple-500/5",
border: "hover:border-purple-500/50",
iconColor: "text-purple-400",
},
{
href: "/month-planner",
group: "content",
icon: Gift,
name: "Free Sample",
description: "Photo, logo and clinic name in. Out come 8 posts with captions and hashtags on a link a clinic can use to download them.",
color: "from-rose-500/20 to-rose-500/5",
border: "hover:border-rose-500/50",
iconColor: "text-rose-400",
},
{
href: "/comic",
group: "content",
icon: MessageSquare,
name: "Comic Strip Maker",
description: "Turn a clinician into a cartoon and post a two slide comic with a punchline about aesthetics safety. 40 conversations, 1080 x 1440, caption included.",
color: "from-yellow-500/20 to-yellow-500/5",
border: "hover:border-yellow-500/50",
iconColor: "text-yellow-400",
},
{
href: "/10free-admin",
group: "admin",
icon: Gift,
name: "10 Free Posts",
description: "Requests from cybersuite.com/premiumfreebies. Vet them, build the 10 posts, stories and reel hooks, then send the private link.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/salesdashboard",
group: "admin",
icon: Crown,
name: "Sales Dashboard",
description: "Your commission only sales partners: every lead, where it is, and the 25% commission earned and paid. Room for 5 partners.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/club-build",
group: "club",
icon: Wand2,
name: "Club Build",
description: "Pick a member who has sent their form, see everything they gave you, build their month and approve it.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/club-admin",
group: "club",
icon: Crown,
name: "Members and Billing",
description: "Add a member, copy their link, change a billing day, cancel or remove someone. £69 club has 5 places, £275 club has 7.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/club-admin#welcome",
group: "club",
icon: Gem,
name: "Welcome Page",
description: "The personal bit every member sees on their front page each month: Rants, Recipes and Reading List.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/club-links",
group: "club",
icon: Users,
name: "Member Portals",
description: "The club as members see it. Open any member's portal or copy their private link to send them.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/youreinvited",
group: "club",
icon: Gift,
name: "Invitation Page",
description: "The £69 club invitation people sign and pay on. Open it to check it, or copy the link to send.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/decnew-admin",
group: "decbundle",
icon: Inbox,
name: "DECEMBER-NEW Inbox",
description: "Everyone who has filled in the DECEMBER-NEW form. Check Monzo, tick payment seen, set their clinic up, then tick done.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/decnew",
group: "decbundle",
icon: Gift,
name: "DECEMBER-NEW Order Form",
description: "The page clinics fill in to order DECEMBER-NEW, with Monzo payment like the Xmas shoot. Open it to check it, or copy the link to share.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/bfdec-admin",
group: "decbundle",
icon: Inbox,
name: "December Bundle Inbox",
description: "Everyone who has asked for a December Bundle. Check Monzo, tick payment seen, upload their 20 posts and 10 photos, publish, then send them their portal link.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/bfdec",
group: "decbundle",
icon: Gift,
name: "December Bundle",
description: "The Black Friday page people use: 20 Xmas posts and 10 Xmas photos in their own portal, £86 with code BFDEC, live now until 8pm tomorrow. Open it to check it, or copy the link to share.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/xmasshoot-admin",
group: "xmasshoot",
icon: Inbox,
name: "Xmas Shoot Inbox",
description: "Everyone who has sent a selfie. Check Monzo, tick payment seen, press Create images, then send them their link.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/xmasshoot",
group: "xmasshoot",
icon: TreePine,
name: "Xmas Shoot Page",
description: "The CYBERSUITE CHRISTMAS SHOOT page people use: demo video, colour, code and payment. Open it to check it, or copy the link to share.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/10free-tracker",
group: "admin",
icon: Gift,
name: "10 Free Tracker",
description: "Everyone who has asked for their 10 free posts: waiting to build, built, sent. Copy the link and code, open WhatsApp and tick off what you have sent.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/cyberstudio",
group: "today",
icon: Wand2,
name: "CYBERSTUDIO",
description: "Pick a client, approve the hooks, tick the photos, and 20 seven slide carousels with captions come out. Schedule Monday, Wednesday, Friday and Sunday, or send to the Client Bank.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/annual",
group: "today",
icon: CalendarRange,
name: "Annual",
description: "A whole year of aesthetics posts, four a week, written and dated. Pick a client, set their font and colours, tick what you want and schedule it or send it to the Client Bank.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/equilibrium",
group: "today",
icon: Flower2,
name: "Equilibrium",
description: "Equilibrium Aesthetics, Worcester: 21 posts from 14 Dec to 14 Feb covering Christmas, New Year, Valentine's, HIFU, Reiki and more. Seven slide carousels in purple and metallic gold, tick what you want and download the slides with their captions.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/client-bank",
group: "today",
icon: Package,
name: "Client Bank",
description: "Park finished carousels and single images against a client with no date attached. Invisible in their portal until you pull it out and schedule it or send it for approval.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/competitor",
group: "admin",
icon: Search,
name: "Competitor Scout",
description: "Private to you. Paste in the research on a client's top nearby competitors and get the full written report in your voice, saved to a library.",
color: "from-amber-500/20 to-amber-500/5",
border: "hover:border-amber-500/50",
iconColor: "text-amber-400",
},
{
href: "/audit",
group: "admin",
icon: ClipboardCheck,
name: "Page Audit",
description: "Private to you. Type in any Instagram handle and get a scored mini audit, a compliance check and a ready-to-send write-up. Every audit is saved so you can see what's working.",
color: "from-teal-500/20 to-teal-500/5",
border: "hover:border-teal-500/50",
iconColor: "text-teal-400",
},
{
href: "/spinwheel",
group: "admin",
icon: RotateCw,
name: "Client Wheel",
description: "One spin, one clinic. Every name stays blurred until it wins. Switch to the blank wheel to spin a winner from any list you type in.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
external: true,
},
{
href: "/morning-motivation",
group: "content",
icon: Sun,
name: "Morning Motivation",
description: "A silent reel in seconds. Your message burnt onto toast, typed on a typewriter or trailing behind a woman on roller boots, with the client's logo, a caption and scheduling built in.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
external: true,
},
{
href: "/clientquestion",
group: "admin",
icon: MessageSquareText,
name: "Client Question",
description: "One link, sent once to the client group chat. Ask a question, clients answer in a text box, every reply lands here under its heading.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/reel-review",
group: "admin",
icon: Clapperboard,
name: "Reel Review",
description: "Clients plan a reel on their own link: pick the goal, get a hook, a teleprompter script, a caption and hashtags. Their plan lands here for you to tweak, then send to the Client Bank or schedule.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
{
href: "/freecall",
group: "admin",
external: true,
icon: CalendarCheck,
name: "Free Call Link",
description: "Your public free call page for non clients, at thecybersuite.com/freecall. Offers a tailored content calendar on the call, with a button to your Google Calendar booking page, Monday to Thursday, 9am to 1pm.",
color: "from-pink-500/20 to-pink-500/5",
border: "hover:border-pink-500/50",
iconColor: "text-pink-400",
},
];

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Hub() {
return <HubInner />;
}

// The Very Vanessa Media Group menu: the same hub, in white and black, without the aesthetics only tools.
export function VvHub() {
return <HubInner variant="vv" />;
}

function HubInner({ variant }: { variant?: "vv" }) {
const vv = variant === "vv";
const { presets } = usePresets();
const [newCount, setNewCount] = useState(0);
const [hwCount, setHwCount] = useState(0);
const [reelCaptionCount, setReelCaptionCount] = useState(0);
const [cqCount, setCqCount] = useState(0);
const [reelPlanCount, setReelPlanCount] = useState(0);
const [chatCount, setChatCount] = useState(0);
const [inboxCount, setInboxCount] = useState(0);
const [freeWaiting, setFreeWaiting] = useState(0);
const [creditLow, setCreditLow] = useState(false);
const [, navigate] = useLocation();
const [query, setQuery] = useState("");
const [showTucked, setShowTucked] = useState(false);
const [activeGroup, setActiveGroup] = useState<"annual" | "work" | "notes" | "today" | "admin" | "content" | "carousel" | "clients" | "club" | "xmasshoot" | "decbundle" | "vvclients">(vv ? "annual" : "notes");
useEffect(() => {
const pw = localStorage.getItem("cybersuite-pw") || "";
if (!pw) return;
const load = () => {
fetch(`${BASE}/api/submissions`, { headers: { "x-app-password": pw, "Authorization": "Bearer " + pw } })
.then((r) => (r.ok ? r.json() : []))
.then((d) => {
const arr = Array.isArray(d) ? d : [];
setNewCount(arr.filter((x: any) => (x.status || "new") === "new").length);
})
.catch(() => {});
};
load();
const id = setInterval(load, 60000);
return () => clearInterval(id);
}, []);

useEffect(() => {
const pw = localStorage.getItem("cybersuite-pw") || "";
if (!pw) return;
const loadHw = () => {
fetch(`${BASE}/api/homework/replies`, { headers: { "x-app-password": pw, "Authorization": "Bearer " + pw } })
.then((r) => (r.ok ? r.json() : { replies: [] }))
.then((d) => {
const arr = Array.isArray(d.replies) ? d.replies : [];
setHwCount(arr.filter((r: any) => r.set && r.set.status === "active").length);
})
.catch(() => {});
};
loadHw();
const id = setInterval(loadHw, 60000);
return () => clearInterval(id);
}, []);

useEffect(() => {
const pw = localStorage.getItem("cybersuite-pw") || "";
if (!pw) return;
const loadReelCaptions = () => {
fetch(`${BASE}/api/reel-captions/submissions`, { headers: { "x-app-password": pw, "Authorization": "Bearer " + pw } })
.then((r) => (r.ok ? r.json() : { submissions: [] }))
.then((d) => {
const arr = Array.isArray(d.submissions) ? d.submissions : [];
setReelCaptionCount(arr.filter((s: any) => s.status === "pending").length);
})
.catch(() => {});
};
loadReelCaptions();
const id2 = setInterval(loadReelCaptions, 60000);
return () => clearInterval(id2);
}, []);

useEffect(() => {
const pw = localStorage.getItem("cybersuite-pw") || "";
if (!pw) return;
const loadInbox = () => {
fetch(`${BASE}/api/inbox/summary`, { headers: { "x-app-password": pw, "Authorization": "Bearer " + pw } })
.then((r) => (r.ok ? r.json() : { unread: 0 }))
.then((d) => setInboxCount(Number(d.unread) || 0))
.catch(() => {});
};
loadInbox();
const idInbox = setInterval(loadInbox, 60000);
return () => clearInterval(idInbox);
}, []);
useEffect(() => {
const pw = localStorage.getItem("cybersuite-pw") || "";
if (!pw) return;
const loadChat = () => {
fetch(`${BASE}/api/client-chat/unseen-count`, { headers: { "x-app-password": pw, "Authorization": "Bearer " + pw } })
.then((r) => (r.ok ? r.json() : { count: 0 }))
.then((d) => setChatCount(Number(d.count) || 0))
.catch(() => {});
};
loadChat();
const idChat = setInterval(loadChat, 30000);
return () => clearInterval(idChat);
}, []);
useEffect(() => {
const pw = localStorage.getItem("cybersuite-pw") || "";
if (!pw) return;
const loadCq = () => {
fetch(`${BASE}/api/client-questions/unseen-count`, { headers: { "x-app-password": pw, "Authorization": "Bearer " + pw } })
.then((r) => (r.ok ? r.json() : { count: 0 }))
.then((d) => setCqCount(Number(d.count) || 0))
.catch(() => {});
fetch(`${BASE}/api/reel-plans/unseen-count`, { headers: { "x-app-password": pw, "Authorization": "Bearer " + pw } })
.then((r) => (r.ok ? r.json() : { count: 0 }))
.then((d) => setReelPlanCount(Number(d.count) || 0))
.catch(() => {});
};
loadCq();
const id3 = setInterval(loadCq, 60000);
return () => clearInterval(id3);
}, []);
useEffect(() => {
const pw = localStorage.getItem("cybersuite-pw") || "";
if (!pw) return;
const loadFree = () => {
fetch(`${BASE}/api/ten-free/requests`, { headers: { "x-app-password": pw, "Authorization": "Bearer " + pw } })
.then((r) => (r.ok ? r.json() : { requests: [] }))
.then((d) => setFreeWaiting((d.requests ?? []).filter((x: { status: string }) => x.status === "new").length))
.catch(() => {});
};
const loadCredit = () => {
fetch(`${BASE}/api/ai-credit-status`, { headers: { "x-app-password": pw, "Authorization": "Bearer " + pw } })
.then((r) => (r.ok ? r.json() : { low: false }))
.then((d) => setCreditLow(!!d.low))
.catch(() => {});
};
loadFree();
loadCredit();
const id4 = setInterval(() => { loadFree(); loadCredit(); }, 60000);
return () => clearInterval(id4);
}, []);
useEffect(() => {
  document.documentElement.classList.add("cs-hub");
  return () => document.documentElement.classList.remove("cs-hub");
}, []);
return (
<div className="min-h-[100dvh] w-full" style={{ background: "#fff", color: "#000" }}>
{creditLow && (
<div style={{ background: "#ff1f8e", color: "#fff", padding: "12px 24px", fontWeight: 800, textAlign: "center" }}>
Your Google AI Studio credits look empty, so Studio portraits are failing. Top up at aistudio.google.com (Billing) and it will start working again by itself.
</div>
)}
{/* Header */}
<header className="py-6 px-8 flex items-center gap-4" style={{ background: vv ? "#fff" : "#000", borderBottom: vv ? "8px solid #000" : "8px solid #ff1f8e" }}>
{!vv && <img src="/sms-logo.png" alt="Social Media Sister" className="h-9 w-auto object-contain" />}
<div>
<span style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 900, fontSize: "2.4rem", lineHeight: 0.9, letterSpacing: "-0.02em", textTransform: "uppercase", color: vv ? "#000" : "#fff", display: "block", transform: "rotate(-1.5deg)" }}>The Cyber<span style={{ color: vv ? "#000" : "#ff1f8e" }}>Suite</span></span>
<span style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 800, fontSize: "0.8rem", letterSpacing: "0.3em", textTransform: "uppercase", color: vv ? "#000" : "#ff1f8e" }}>{vv ? "Very Vanessa Media Group" : "Social Media Sister"}</span>
</div>

  {vv && <Link href="/veryvanessa" className="ml-auto text-sm" style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 900, textTransform: "uppercase", border: "3px solid #000", color: "#000", padding: "8px 16px", borderRadius: 999 }}>Very Vanessa</Link>}
  <button
    type="button"
    onClick={() => {
      localStorage.removeItem("cybersuite-auth");
      localStorage.removeItem("cybersuite-pw");
      window.location.href = "/";
    }}
    className={`${vv ? "" : "ml-auto "}flex items-center gap-2 text-sm transition-colors`}
    style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 900, textTransform: "uppercase", background: vv ? "#000" : "#ff1f8e", color: vv ? "#fff" : "#000", padding: "10px 18px", borderRadius: 999 }}
    >
  <LogOut className="w-4 h-4" />
  Log out
  </button>
</header>

{/* Grid */}
<main className="max-w-5xl mx-auto px-6 py-12">
<p className="mb-10" style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 900, fontSize: "clamp(2rem,5vw,3.6rem)", lineHeight: 0.95, textTransform: "uppercase", letterSpacing: "-0.02em", color: "#000" }}>Pick a tool. <span className="" style={{ color: vv ? "#000" : "#ff1f8e", display: "inline-block", transform: "rotate(-2deg)" }}>{vv ? "Make it count." : "Make it loud."}</span></p>

{vv && (() => {
  const vvPreset = presets.find((p) => /very\s*vanessa/i.test(p.name));
  const vvTiles = [
    { label: "Annual", sub: "A year of hooks", icon: CalendarRange, onClick: () => { setActiveGroup("annual"); window.scrollTo({ top: 0, behavior: "smooth" }); } },
    { label: "Bank", sub: "Parked posts, ready to schedule", icon: Library, href: "/client-bank" },
    { label: "Schedule", sub: "What goes out and when", icon: CalendarClock, href: vvPreset ? `/scheduler?client=${encodeURIComponent(vvPreset.name)}` : "/scheduler" },
  ];
  const tStyle = { background: "#000", color: "#fff", border: "4px solid #000", borderRadius: 4, boxShadow: "6px 6px 0 #ff1493", fontFamily: "'League Spartan', sans-serif", fontWeight: 900, textTransform: "uppercase" as const, textDecoration: "none", textAlign: "left" as const };
  const inner = (t: typeof vvTiles[number]) => (<><t.icon className="w-8 h-8 shrink-0" /><span style={{ lineHeight: 1 }}><span style={{ display: "block", fontSize: "1.8rem" }}>{t.label}</span><span style={{ display: "block", fontSize: "0.8rem", letterSpacing: "0.08em" }}>{t.sub}</span></span></>);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
      {vvTiles.map((t) => "href" in t && t.href
        ? <a key={t.label} href={t.href} className="flex items-center gap-3 p-5 transition-all duration-200 hover:-translate-y-1" style={tStyle}>{inner(t)}</a>
        : <button key={t.label} type="button" onClick={(t as any).onClick} className="flex items-center gap-3 p-5 transition-all duration-200 hover:-translate-y-1" style={tStyle}>{inner(t)}</button>)}
    </div>
  );
})()}
<div className={vv ? "hidden" : "grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6"}>
{[
  { href: "/reels-on-wheels", label: "Reels on Wheels", sub: "The take-with-you reel editor", icon: Clapperboard, bg: "#ff1f8e", fg: "#000" },
  { href: "/client-bank", label: "Client Bank", sub: "Parked posts, ready to schedule", icon: Library, bg: "#000", fg: "#ff1f8e" },
  { href: "/scheduler", label: "Posting Schedule", sub: "What goes out and when", icon: CalendarClock, bg: "#000", fg: "#ff1f8e" },
  { href: "/today", label: "Today", sub: "What needs doing now", icon: Sun, bg: "#000", fg: "#ff1f8e" },
  { href: "/annual", label: "Annual", sub: "A year of posts per client", icon: CalendarRange, bg: "#000", fg: "#ff1f8e" },
].map((t) => (
  <Link
    key={t.href}
    href={t.href}
    className="flex items-center gap-3 p-4 transition-all duration-200 hover:-translate-y-1"
    style={{ background: vv ? (t.bg === "#000" ? "#000" : "#fff") : t.bg, color: vv ? (t.bg === "#000" ? "#fff" : "#000") : t.fg, border: "4px solid #000", borderRadius: 4, boxShadow: vv ? "6px 6px 0 #000" : (t.bg === "#000" ? "6px 6px 0 #ff1f8e" : "6px 6px 0 #000"), fontFamily: "'League Spartan', sans-serif", fontWeight: 900, textTransform: "uppercase", textDecoration: "none" }}
  >
    <t.icon className="w-7 h-7 shrink-0" />
    <span style={{ lineHeight: 1 }}>
      <span style={{ display: "block", fontSize: "1.4rem" }}>{t.label}</span>
      <span style={{ display: "block", fontSize: "0.8rem", letterSpacing: "0.08em" }}>{t.sub}</span>
    </span>
  </Link>
))}
</div>

{!vv && <WhatsAppChatBox />}

{/* Group tabs */}
<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-8">
{[
{ key: "annual", label: "Annual", icon: CalendarRange },
{ key: "work", label: "VVMG Work", icon: Sparkles },
{ key: "vvclients", label: "Clients", icon: Users },
{ key: "notes", label: "Notes", icon: FileText },
{ key: "studio", label: "Studio", icon: Wand2, href: "/studio" },
{ key: "today", label: "Today & Clients" },
{ key: "admin", label: "Admin" },
{ key: "content", label: "Content Creation", icon: Wand2 },
{ key: "carousel", label: "Carousel" },
{ key: "clients", label: "Clients", icon: Users },
{ key: "club", label: "Club", icon: Crown },
{ key: "xmasshoot", label: "Xmas Shoot", icon: TreePine },
{ key: "decbundle", label: "December Bundle", icon: Gift },
{ key: "photoshop", label: "Photo Shop", icon: Camera, href: "/photoshop" },
].filter((tab) => vv ? (tab.key === "annual" || tab.key === "work" || tab.key === "vvclients") : (tab.key !== "annual" && tab.key !== "work" && tab.key !== "vvclients")).map((tab) => {
const on = activeGroup === tab.key;
return (
<button
key={tab.key}
type="button"
onClick={() => { if ("href" in tab && tab.href) { navigate(tab.href); return; } setActiveGroup(tab.key as typeof activeGroup); }}
className="p-4 text-left transition-all duration-200 hover:-translate-y-1"
style={{ background: vv ? (on ? "#fff" : "#000") : (on ? "#ff1f8e" : "#000"), color: vv ? (on ? "#000" : "#fff") : (on ? "#000" : "#ff1f8e"), border: "4px solid #000", borderRadius: 4, boxShadow: vv ? "6px 6px 0 #000" : (on ? "6px 6px 0 #000" : "6px 6px 0 #ff1f8e"), fontFamily: "'League Spartan', sans-serif", fontWeight: 900, textTransform: "uppercase", fontSize: "1rem", }}
>
<span className="flex items-center gap-2">
{"icon" in tab && tab.icon ? <tab.icon className="w-5 h-5 shrink-0" /> : null}
{tab.label}
</span>
</button>
);
})}
</div>

{vv && activeGroup === "work" && (() => {
  const vvPreset = presets.find((p) => /very\s*vanessa/i.test(p.name));
  const byName = (n: string) => TOOLS.find((t) => t.name === n)!;
  const work: Tool[] = [
    byName("VVMG Hook Bank"),
    { ...byName("Daily Focus"), name: "Posts and tools", description: "Very Vanessa's own client page with all her tools.", href: vvPreset ? `/client/${vvPreset.id}` : "/client-bank" },
    byName("Studio"),
    byName("Reels on Wheels"),
    byName("Client Bank"),
    { ...byName("Posting Scheduler"), href: vvPreset ? `/scheduler?client=${encodeURIComponent(vvPreset.name)}` : "/scheduler" },
    byName("Yet to post"),
    byName("Today"),
    { ...byName("Health Check"), name: "Audits", description: "Free VVMG audits for Jill's contacts: the queue and the audit tool.", href: "/vvaudits" },
  ];
  return <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">{work.map((tool, i) => <ToolCard key={tool.href + tool.name} idx={i} tool={tool} vv />)}</div>;
})()}
{vv && activeGroup === "vvclients" && <VvClients />}
{activeGroup === "annual" && <div className="text-black"><AnnualGate sector="social" /></div>}
{activeGroup === "notes" && <NotesWorkspace />}

{/* Search */}
{!vv && activeGroup !== "notes" && activeGroup !== "annual" && <input
  value={query}
  onChange={(e) => setQuery(e.target.value)}
  placeholder="Search every tool..."
  className="w-full mb-8 px-4 py-3 outline-none"
  style={{ border: "4px solid #000", borderRadius: 4, fontFamily: "'League Spartan', sans-serif", fontWeight: 800, fontSize: "1.1rem", textTransform: "uppercase" }}
/>}

{/* Filtered grid */}
{!vv && activeGroup !== "notes" && activeGroup !== "annual" && (() => {
  const q = query.trim().toLowerCase();
  const badgeFor = (tool: Tool) => tool.href === "/inbox" ? inboxCount : tool.href === "/submissions" ? newCount : tool.href === "/homework" ? hwCount : tool.href === "/reel-captioning" ? reelCaptionCount : tool.href === "/clientquestion" ? cqCount : tool.href === "/reel-review" ? reelPlanCount : tool.href === "/client-chat" ? chatCount : tool.href === "/10free-admin" || tool.href === "/10free-tracker" ? freeWaiting : 0;
  if (q) {
    const found = TOOLS.filter((t) => !HIDDEN_TOOLS.has(t.name) && !(vv && AESTHETICS_ONLY.has(t.name)) && !(!vv && VV_ONLY.has(t.name)) && (t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)));
    return found.length ? <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">{found.map((tool, i) => <ToolCard key={tool.href + tool.name} idx={i} tool={tool} badge={badgeFor(tool)} vv={vv} />)}</div> : <p style={{ fontWeight: 800 }}>Nothing matches that.</p>;
  }
  if (activeGroup === "clients") return <ClientsGrid />;
  const inGroup = TOOLS.filter((tool) => tool.group === activeGroup && !(vv && AESTHETICS_ONLY.has(tool.name)) && !(!vv && VV_ONLY.has(tool.name)));
  const live = inGroup.filter((tool) => !HIDDEN_TOOLS.has(tool.name));
  const tucked = inGroup.filter((tool) => HIDDEN_TOOLS.has(tool.name));
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">{live.map((tool, i) => <ToolCard key={tool.href + tool.name} idx={i} tool={tool} badge={badgeFor(tool)} vv={vv} />)}</div>
      {activeGroup === "club" && <ClubMemberTiles />}
      {tucked.length > 0 && (
        <div className="mt-10">
          <button type="button" onClick={() => setShowTucked((v) => !v)} className="px-4 py-2" style={{ border: "3px solid #000", borderRadius: 4, fontFamily: "'League Spartan', sans-serif", fontWeight: 900, textTransform: "uppercase" }}>{showTucked ? "Hide" : "Show"} tucked away ({tucked.length})</button>
          {showTucked && <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 mt-5">{tucked.map((tool, i) => <ToolCard key={tool.href + tool.name} idx={i} tool={tool} badge={badgeFor(tool)} vv={vv} />)}</div>}
        </div>
      )}
    </>
  );
})()}
</main>

<footer className="mt-8 px-8 py-5 flex justify-center gap-6 text-xs" style={{ color: "#000", borderTop: vv ? "4px solid #000" : "4px solid #ff1f8e" }}>
<Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
<Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
<Link href="/data-deletion" className="hover:text-foreground transition-colors">Data Deletion</Link>
<Link href="/settings" className="hover:text-foreground transition-colors">Settings</Link>
{vv && <span className="opacity-60">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</span>}
</footer>
</div>
);
}

type Tool = typeof TOOLS[number];

function ToolCard({ tool, badge = 0, idx = 0, vv = false }: { tool: Tool; badge?: number; idx?: number; vv?: boolean }) {
const Icon = tool.icon;
const dark = idx % 2 === 0;
const bg = vv ? (dark ? "#000" : "#fff") : (dark ? "#000" : "#ff1f8e");
const fg = vv ? (dark ? "#fff" : "#000") : (dark ? "#ff1f8e" : "#000");
const cardBody = (
<div className="group relative p-5 cursor-pointer transition-all duration-200 hover:-translate-y-1 h-full" style={{ background: bg, color: fg, border: "4px solid #000", borderRadius: 4, boxShadow: `6px 6px 0 ${vv ? "#000" : dark ? "#ff1f8e" : "#000"}`, }}>
{badge > 0 && (
<span className="absolute -top-3 -right-3 z-10 min-w-[26px] h-[26px] px-1.5 flex items-center justify-center rounded-full text-xs font-black" style={{ background: "#fff", color: "#000", border: "3px solid #000" }}>
{badge > 99 ? "99+" : badge}
</span>
)}
<div className="mb-3" style={{ color: fg }}>
<Icon className="w-8 h-8" strokeWidth={2.5} />
</div>
<h2 style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 900, fontSize: "1.5rem", lineHeight: 0.95, textTransform: "uppercase", letterSpacing: "-0.01em", color: fg, marginBottom: 6 }}>{tool.name}</h2>
<p style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 600, fontSize: "0.9rem", lineHeight: 1.15, color: dark ? "#fff" : "#000", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{tool.description}</p>
</div>
);
if ((tool as any).external) {
return (
<a href={tool.href} target="_blank" rel="noopener noreferrer">
{cardBody}
</a>
);
}
return (
<Link href={tool.href}>
{cardBody}
</Link>
);
}

// CLUB: one tile per active member, opening her own client page with all the tools (made the first time she is pressed).
function ClubMemberTiles() {
  const [, nav] = useLocation();
  const [members, setMembers] = useState<{ id: string; name: string; plan: string; clinic: string }[]>([]);
  const [busy, setBusy] = useState("");
  const BASE_ = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
  const pw = localStorage.getItem("cybersuite-pw") || "";
  const hdr = { "x-app-password": pw, Authorization: "Bearer " + pw };
  useEffect(() => {
    fetch(`${BASE_}/api/club/members`, { headers: hdr }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      const arr = (d?.members ?? d ?? []) as any[];
      setMembers(arr.filter((m) => m.status === "active").map((m) => ({ id: m.id, name: m.name, plan: m.plan, clinic: m.details?.clinicName || "" })));
    }).catch(() => {});
  }, []);
  const open = async (id: string) => {
    setBusy(id);
    try {
      const r = await fetch(`${BASE_}/api/club/members/${id}/client-page`, { method: "POST", headers: hdr });
      const j = await r.json();
      if (j?.id) nav(`/client/${j.id}`);
    } finally { setBusy(""); }
  };
  if (!members.length) return null;
  return (
    <div className="mt-10">
      <h2 style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 900, fontSize: "1.4rem", textTransform: "uppercase", marginBottom: 12 }}>Club members</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
        {members.map((m, i) => {
          const dark = i % 2 === 0;
          const fg = dark ? "#ff1f8e" : "#000";
          return (
            <button key={m.id} type="button" onClick={() => open(m.id)} disabled={busy === m.id} className="text-left p-5 transition-all duration-200 hover:-translate-y-1" style={{ background: dark ? "#000" : "#ff1f8e", color: fg, border: "4px solid #000", borderRadius: 4, boxShadow: `6px 6px 0 ${dark ? "#ff1f8e" : "#000"}` }}>
              <Users className="w-8 h-8 mb-3" strokeWidth={2.5} />
              <div style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 900, fontSize: "1.5rem", lineHeight: 0.95, textTransform: "uppercase" }}>{m.name}</div>
              <div style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 600, fontSize: "0.9rem", color: dark ? "#fff" : "#000", marginTop: 6 }}>{busy === m.id ? "Opening..." : `${m.plan === "69" ? "£69" : "£275"} club${m.clinic ? ` · ${m.clinic}` : ""}`}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// VVMG CLIENTS: every client that is not an aesthetics clinic, one section per industry, each opening that client's own page or preset.
// To add a new non aesthetics client, add its name pattern to the right industry below (or add a new industry).
const VV_INDUSTRIES: { industry: string; match: RegExp; own?: string }[] = [
  { industry: "Construction", match: /hammered/i, own: "/hammered" },
  { industry: "Pubs and bars", match: /free(house|hold)/i, own: "/freehouse" },
  { industry: "Solicitors", match: /suits/i, own: "/suits" },
  { industry: "Will writing and legal", match: /oneela/i },
  { industry: "Hair, barbers and nails", match: /hair by leah|rebecca webster|cut\s*throat|nail corner/i },
  { industry: "Recruitment", match: /tailored recruitment/i, own: "/tailored" },
  { industry: "Social media and business", match: /media madhouse|tips and hacks/i },
];
// Clients that must exist as presets. If one is missing it is created once, here, so it appears straight away.
const VV_MUST_EXIST = ["Oneela Protects"];
function VvClients() {
  const { presets, loading, fetchPresets } = usePresets();
  const asked = useRef(false);
  useEffect(() => {
    if (loading || asked.current) return;
    const missing = VV_MUST_EXIST.filter((n) => !presets.some((p) => p.name.toLowerCase() === n.toLowerCase()));
    if (!missing.length) return;
    asked.current = true;
    Promise.all(missing.map((name) => fetch(`${BASE}/api/presets`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) }).catch(() => null)))
      .then(() => { fetchPresets(); });
  }, [loading, presets, fetchPresets]);
  if (loading) return <p style={{ fontWeight: 800 }}>Loading...</p>;
  const sections = VV_INDUSTRIES.map((ind) => ({
    ...ind,
    items: presets.filter((p) => ind.match.test(p.name)).sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" })),
  })).filter((sec) => sec.items.length > 0);
  if (!sections.length) return <p style={{ fontWeight: 800 }}>No non aesthetics clients found yet.</p>;
  return (
    <div className="space-y-10">
      {sections.map((sec) => (
        <div key={sec.industry}>
          <h2 style={{ fontFamily: "'League Spartan', sans-serif", fontWeight: 900, fontSize: "1.4rem", textTransform: "uppercase", marginBottom: 12, color: "#000" }}>{sec.industry}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {sec.items.map((p, i) => (
              <ToolCard key={p.id} idx={i} vv tool={{ href: sec.own ?? `/client/${p.id}`, group: "clients", icon: Users, name: p.name, description: p.seoArea || sec.industry, color: "", border: "", iconColor: "" }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// CLIENTS: one icon per client in alphabetical order, each opening that client's own page.
const OWN_PAGES: [RegExp, string][] = [[/ryder/i, "/ryder"], [/lisa.*academy|academy.*lisa/i, "/lisa"], [/clare/i, "/clare"], [/castle/i, "/castle"], [/kathryn/i, "/kathryn"]];
function ClientsGrid() {
  const { presets, loading } = usePresets();
  // Club members' pages stay in the Club tab, except the members named here, who also get an icon among the clients (favour extras).
  const CLUB_ICONS_TOO = /natasha|l\.?h\.?d/i;
  const list = [...presets].filter((p) => !/\(club\)$/i.test(p.name) || CLUB_ICONS_TOO.test(p.name)).sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  if (loading) return <p style={{ fontWeight: 800 }}>Loading...</p>;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {list.map((p, i) => {
        const href = OWN_PAGES.find(([re]) => re.test(p.name))?.[1] ?? `/client/${p.id}`;
        return <ToolCard key={p.id} idx={i} tool={{ href, group: "clients", icon: Users, name: p.name, description: p.seoArea || "Open their tools", color: "", border: "", iconColor: "" }} />;
      })}
    </div>
  );
}
