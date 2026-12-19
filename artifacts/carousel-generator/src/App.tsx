
import AdventCalendar from "@/pages/advent-calendar";
import Magazine from "@/pages/magazine";
import MagazineMaker from "@/pages/magazine-maker";
import MagazinePost from "@/pages/magazine-post";
import MonthStart from "@/pages/month-start";
import { Switch, Route, Router as WouterRouter, useRoute, useLocation } from "wouter";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthGate } from "@/components/auth-gate";
import NotFound from "@/pages/not-found";
import NinetyNineClub from "@/pages/ninety-nine-club";
import PublicRants from "@/pages/rants-feed";
import Coffee from "@/pages/coffee";
import FreeCall from "@/pages/freecall";
import DailyFocus from "@/pages/daily-focus";
import FourWeeks from "@/pages/four-weeks";
import NailSalons from "@/pages/nail-salons";
import Hairdressers from "@/pages/hairdressers";
import BasicPosts from "@/pages/basic-posts";
import Treatments from "@/pages/treatments";
import No1Page from "@/pages/no1";
import No1StaticsPage from "@/pages/no1-statics";
import RyderPage from "@/pages/ryder";
import RyderDashboard from "@/pages/ryder-dashboard";
import ClarePage from "@/pages/clare";
import { DrVPage, PuraPage, AnnorlundaPage, TeviotPage, ClientByIdPage, ClientsIndexPage } from "@/pages/client-hub";
import UniversalPage from "@/pages/universal";
import LisaPage from "@/pages/lisa";
import CastlePage from "@/pages/castle";
import KathrynPage from "@/pages/kathryn";
import No1SectionsPage from "@/pages/no1sections";
import FontLabPage from "@/pages/font-lab";
import UniquePosts from "@/pages/unique";
import MonthPlanner from "@/pages/month-planner";
import Mens from "@/pages/mens";
import NinetyDays from "@/pages/ninety-days";
import NovemberPosts from "@/pages/november-posts";
import DecemberNew from "@/pages/december-new";
import Empower from "@/pages/empower";
import Lux from "@/pages/lux";
import HalloweenPosts from "@/pages/halloween-posts";
import VouchersPage from "@/pages/vouchers";
import YetToPost from "@/pages/yet-to-post";
import Hub, { VvHub } from "@/pages/hub";
import Home from "@/pages/home";
import SingleImage from "@/pages/single-image";
import Stories from "@/pages/stories";
import Presets from "@/pages/presets";
import CaptionLibrary from "@/pages/caption-library";
import Calendar from "@/pages/calendar";
import Analytics from "@/pages/analytics";
import Approval from "@/pages/approval";
import ApprovePublic from "@/pages/approve-public";
import ClientPortal from "@/pages/client-portal";
import ShowcaseBuilder from "@/pages/showcase-builder";
import SeamlessBulk from "@/pages/seamless-bulk";
import BannerTool from "@/pages/banner-tool";
import NewsletterMaker from "@/pages/newsletter-maker";
import AboutMeStudio from "@/pages/about-me-studio";
import ShowcasePlayer from "@/pages/showcase-player";
import MetaOAuthResult from "@/pages/meta-oauth-result";
import Reels from "@/pages/reels";
import VideoOverlay from "@/pages/video-overlay";
import Scheduler from "@/pages/scheduler";
import Library from "@/pages/library";
import BulkConnectReview from "@/pages/bulk-connect-review";
import About from "@/pages/about";
import AboutMe from "@/pages/about-me";
import AboutPublic from "@/pages/about-public";
import SeamlessCarousel from "@/pages/seamless-caro-builder";
import BackgroundBuilder from "@/pages/background-builder";
import HighlightCovers from "@/pages/highlight-covers";
import SelfieCarousels from "@/pages/selfie-carousels";
import AiPortraitStudio from "@/pages/ai-portrait-studio";
import FreeSample from "@/pages/free-sample";
import Landing from "@/pages/landing";
import SamplePublic from "@/pages/sample-public";
import SampleRequest from "@/pages/sample-request";
import PackOrder from "@/pages/pack-order";
import PackReview from "@/pages/pack-review";
import PackPublic from "@/pages/pack-public";
import No1Feed from "@/pages/no1-feed";
import ComicPage from "@/pages/comic";
import Onboard from "@/pages/onboard";
import SubmitBeforeAfter from "@/pages/submit";
import ClientQuestion from "@/pages/client-question";
import BeforeAfterMaker from "@/pages/before-after";
import Submissions from "@/pages/submissions";
import OnboardChoosePage from "@/pages/onboard-choose-page";
import OnboardSuccess from "@/pages/onboard-success";
import DmAutomations from "@/pages/dm-automations";
import Intake from "@/pages/intake";
import Privacy from "@/pages/privacy";
import Prizes from "@/pages/prizes";
import DecWheel from "@/pages/decwheel";
import JoinGroup from "@/pages/joingroup";
import Terms from "@/pages/terms";
import DataDeletion from "@/pages/data-deletion";
import Splash from "@/pages/splash";
import BulkImportTemplates from "@/pages/bulk-import-templates";
import DmPrompts from "@/pages/dm-prompts";
import ReelScripts from "@/pages/reel-scripts";
import Podcast from "@/pages/podcast";
import Competition from "@/pages/competition";
import BundleBuilder from "@/pages/bundle-builder";
import BundlePreview from "@/pages/bundle-preview";
import BundleRequest from "@/pages/bundle-request";
import BundleRequestsDashboard from "@/pages/bundle-requests-dashboard";
import ReviewsHub from "@/pages/reviews-hub";
import FounderSignup from "@/pages/founder-signup";
import FounderWelcome from "@/pages/founder-welcome";
import StrategyLibrary from "@/pages/strategy-library";
import Brand from "@/pages/brand";
import UploadSchedule from "@/pages/upload-schedule";
import VeoVideo from "@/pages/veo-video";
import BulkCarousel from "@/pages/bulk-carousel";
import AnimatedCarousels from "@/pages/animated-carousels";
import PersonalPage from "@/pages/personal-page";
import MemeGenerator from "@/pages/meme-generator";
import QuoteGenerator from "@/pages/quote-generator";
import BulkStories from "@/pages/bulk-stories";
import CsvSlideCarousel from "@/pages/csv-slide-carousel";
import Stylish from "@/pages/stylish";
import ClientStylish from "@/pages/client-stylish";
import GettingToKnowYou from "@/pages/getting-to-know-you";
import KnowMePublic from "@/pages/know-me-public";
import Welcome from "@/pages/welcome";
import TreatmentsForm from "@/pages/treatments-form";
import FontLabForm from "@/pages/fontlab-form";
import WebQuestionaire from "@/pages/webquestionaire";
import LtbhForm from "@/pages/ltbh-form";
import OneelaForm from "@/pages/oneela";
import LtbhMembers from "@/pages/ltbh-members";
import LtbhHome from "@/pages/ltbh-home";
import Ratm from "@/pages/ratm";
import TailoredHome from "@/pages/trp-home";
import VeryVanessaHome from "@/pages/vv-home";
import VvAuditRequest from "@/pages/vv-audit-request";
import VvAuditsPage from "@/pages/vv-audits";
import VvHooksPage from "@/pages/vv-hooks";
import TrpForm from "@/pages/trp-form";
import LtbhPerson from "@/pages/ltbh-person";
import ClientTreatments from "@/pages/client-treatments";
import EditorialPosts from "@/pages/editorial-posts";
import ContentPreview from "@/pages/content-preview";
import ClientBankView from "@/pages/client-bank-view";
import ReelPlanner from "@/pages/reel-planner";
import ReelReview from "@/pages/reel-review";
import PreviewIndex from "@/pages/preview-index";
import Settings from "@/pages/settings";
import CanvaOAuthResult from "@/pages/canva-oauth-result";
import GoogleOAuthResult from "@/pages/google-oauth-result";
import ApprovalBundles from "@/pages/approval-bundles";
import PhotoReview from "@/pages/photo-review";
import ClientApproval from "@/pages/client-approval";
import ContentGenerator from "@/pages/content-generator";
import CsvCreator from "@/pages/csv-creator";
import ClientPortalView from "@/pages/client-portal-view";
import Blog from "@/pages/blog";
import Broadcasts from "@/pages/broadcasts";
import Reports from "@/pages/reports";
import SocialWrapped from "@/pages/social-wrapped";
import BlogPublic from "@/pages/blog-public";
import RantPublic from "@/pages/rant-public";
import TweetMaker from "@/pages/tweet-maker";
import Perfecter from "@/pages/perfecter";
import Slideshow from "@/pages/slideshow";
import RevenueIdeas from "@/pages/revenue-ideas";
import CompetitorScout from "@/pages/competitor-scout";
import AuditPage from "@/pages/audit";
import News from "@/pages/news";
import Today from "@/pages/today";
import Checklist from "@/pages/checklist";
import CatchUpPlan from "@/pages/catch-up";
import ResourceLibrary from "@/pages/resources";
import HealthCheck from "@/pages/health-check";
import Homework from "@/pages/homework";
import ReelProgress from "@/pages/reel-progress";
import ReelCaptioning from "@/pages/reel-captioning";
import EngagingReels from "@/pages/engaging-reels";
import ReelsChallengeAdmin from "@/pages/reels-challenge-admin";
import BonusContent from "@/pages/bonus-content";
import ClientBank from "@/pages/client-bank";
import Annual from "@/pages/annual";
import Equilibrium from "@/pages/equilibrium";
import DailyFive from "@/pages/daily-five";
import ReelsOnWheels from "@/pages/reels-on-wheels";
import InjectorReels from "@/pages/injector-reels";
import TenFreePosts from "@/pages/ten-free-posts";
import HammeredFreebies from "@/pages/hammered-freebies";
import ChooseBusiness from "@/pages/choose-business";
import HammeredHome from "@/pages/hammered-home";
import HammeredTool from "@/pages/hammered";
import HammeredLinks from "@/pages/hammered-links";
import HammeredPerformance from "@/pages/hammered-performance";
import InboxPage from "@/pages/inbox";
import CommentsPage from "@/pages/comments";
import ClientChatPage from "@/pages/client-chat";
import FollowerPipelinePage from "@/pages/follower-pipeline";
import GoogleReviewsPage from "@/pages/google-reviews";
import GoogleAnalyticsPage from "@/pages/google-analytics";
import ConnectGooglePage from "@/pages/connect-google";
import ChasePage from "@/pages/chase";
import NotesPage from "@/pages/notes";
import StudioPage from "@/pages/studio-tab";
import CyberStudio from "@/pages/cyberstudio";
import TenFreePublic from "@/pages/ten-free-public";
import YearPass from "@/pages/yearpass";
import YearPassAdmin from "@/pages/yearpass-admin";
import SalesDashboard from "@/pages/sales-dashboard";
import SalesSignup from "@/pages/sales-signup";
import LinkStats from "@/pages/link-stats";
import CrmPage from "@/pages/crm-page";
import SuitsCrmPage from "@/pages/suits-crm-page";
import BlackFriday26 from "@/pages/blackfriday26";
import HammeredBlackFriday from "@/pages/hammered-blackfriday";
import BlackFriday26Stats from "@/pages/blackfriday26-stats";
import SmsKirstyStats from "@/pages/sms-kirsty-stats";
import HammeredSales from "@/pages/hammered-sales";
import HammeredProposal18 from "@/pages/hammered-proposal18";
import HammeredProposal from "@/pages/hammered-proposal";
import SmsPerformance from "@/pages/sms-performance";
import PostPlan from "@/pages/post-plan";
import FreehouseFreebies from "@/pages/freehouse-freebies";
import FreehouseHome from "@/pages/freehouse-home";
import SuitsHome from "@/pages/suits-home";
import TipsHacksHome from "@/pages/tipshacks-home";
import FreehouseTool from "@/pages/freehouse";
import FreeholdTextPosts from "@/pages/freehouse-text-posts";
import FreehouseLinks from "@/pages/freehouse-links";
import FreehousePerformance from "@/pages/freehouse-performance";
import FreehouseSales from "@/pages/freehouse-sales";
import FreehouseProposal18 from "@/pages/freehouse-proposal18";
import FreehouseProposal from "@/pages/freehouse-proposal";
import SalesProposal from "@/pages/sales-proposal";
import TenFreeAdmin from "@/pages/ten-free-admin";
import XmasBuild from "@/pages/xmas-build";
import ClubAdmin from "@/pages/club-admin";
import ClubLinks from "@/pages/club-links";
import ClubBuilder from "@/pages/club-builder";
import ClubBuild from "@/pages/club-build";
import ClubPortal from "@/pages/club-portal";
import ClubInvite from "@/pages/club-invite";
import SmsKirsty from "@/pages/sms-kirsty";
import KirstyProposal from "@/pages/kirsty-proposal";
import JillSocialProposal from "@/pages/jill-social-proposal";
import JillProp from "@/pages/jill-prop";
import TrpCollab from "@/pages/trp-collab";
import TrpToolsPage from "@/pages/trp-toolspage";
import TrpContract from "@/pages/trp-contract";
import OneelaProposal from "@/pages/oneela-proposal";
import TrpMarketingSuite from "@/pages/trp-marketing-suite";
import TrpMagnetLanding from "@/pages/trp-magnet-landing";
import TrpMagnetDemo from "@/pages/trp-magnet-demo";
import { MAGNET_DOCS } from "@/pages/trp-magnet-docs";
import TrpSuite from "@/pages/trp-suite";
import TrpFeed from "@/pages/trp-feed";
import SocialsJillClient from "@/pages/socials-jill-client";
import TenFreeTracker from "@/pages/ten-free-tracker";
import Over50 from "@/pages/over50";
import Photoshoot, { PhotosView } from "@/pages/photoshoot";
import Shop from "@/pages/shop";
import SecretShop from "@/pages/secretshop";
import PhotoshootAdmin from "@/pages/photoshoot-admin";
import XmasShoot, { XmasShootView } from "@/pages/xmasshoot";
import XmasShootAdmin from "@/pages/xmasshoot-admin";
import PhotoBundles, { PhotoBundlesView, PhotoShop } from "@/pages/photobundles";
import BundleShootAdmin from "@/pages/bundleshoot-admin";
import BfDec, { BfDecView } from "@/pages/bfdec";
import BfDecAdmin from "@/pages/bfdec-admin";
import DecNew from "@/pages/decnew";
import DecNewAdmin from "@/pages/decnew-admin";
import VoucherOrder from "@/pages/voucher-order";
import VoucherCollect from "@/pages/voucher-collect";

const queryClient = new QueryClient();

// Client facing pages wear the same brilliant white theme as the signed in CyberSuite (the cs-light class on <html>).
function LightPage({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.add("cs-light");
    return () => document.documentElement.classList.remove("cs-light");
  }, []);
  return <>{children}</>;
}

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location]);
  return null;
}

function ProtectedRouter() {
  return (
    <Switch>
      <Route path="/hub" component={Hub} />
      <Route path="/vvhub" component={VvHub} />
      <Route path="/crmpage" component={CrmPage} />
      <Route path="/vvaudits" component={VvAuditsPage} />
      <Route path="/vvhooks" component={VvHooksPage} />
      <Route path="/suitscrm" component={SuitsCrmPage} />
      <Route path="/blackfriday26/stats" component={BlackFriday26Stats} />
      <Route path="/smskirsty/stats" component={SmsKirstyStats} />
      <Route path="/10free-admin" component={TenFreeAdmin} />
      <Route path="/xmas-build" component={XmasBuild} />
      <Route path="/club-admin" component={ClubAdmin} />
      <Route path="/club-links" component={ClubLinks} />
      <Route path="/club-builder" component={ClubBuilder} />
      <Route path="/club-build" component={ClubBuild} />
      <Route path="/yearpass-admin" component={YearPassAdmin} />
      <Route path="/photoshoot-admin" component={PhotoshootAdmin} />
      <Route path="/xmasshoot-admin" component={XmasShootAdmin} />
      <Route path="/bundleshoot-admin" component={BundleShootAdmin} />
      <Route path="/bfdec-admin" component={BfDecAdmin} />
      <Route path="/decnew-admin" component={DecNewAdmin} />
      <Route path="/10free-tracker" component={TenFreeTracker} />
      <Route path="/magazine" component={Magazine} />
      <Route path="/magazinemaker" component={MagazineMaker} />
      <Route path="/magazinepost" component={MagazinePost} />
      <Route path="/monthstart" component={MonthStart} />
      <Route path="/daily-focus" component={DailyFocus} />
      <Route path="/post-plan" component={PostPlan} />
      <Route path="/four-weeks" component={FourWeeks} />
      <Route path="/nail-salons" component={NailSalons} />
      <Route path="/hairdressers" component={Hairdressers} />
      <Route path="/basic-posts" component={BasicPosts} />
      <Route path="/treatments" component={Treatments} />
      <Route path="/no1" component={No1Page} />
      <Route path="/no1statics" component={No1StaticsPage} />
      <Route path="/ryder" component={RyderPage} />
      <Route path="/ryderdashboard">{() => <RyderDashboard />}</Route>
      <Route path="/hammeredposts" component={HammeredTool} />
      <Route path="/hammeredlinks" component={HammeredLinks} />
      <Route path="/hammeredperformance" component={HammeredPerformance} />
      <Route path="/smsperformance" component={SmsPerformance} />
      <Route path="/freehouseposts" component={FreehouseTool} />
      <Route path="/freeholdtext" component={FreeholdTextPosts} />
      <Route path="/freehouselinks" component={FreehouseLinks} />
      <Route path="/freehouseperformance" component={FreehousePerformance} />
      <Route path="/inbox" component={InboxPage} />
      <Route path="/comments" component={CommentsPage} />
      <Route path="/client-chat" component={ClientChatPage} />
      <Route path="/follower-pipeline" component={FollowerPipelinePage} />
      <Route path="/google-reviews" component={GoogleReviewsPage} />
      <Route path="/google-analytics" component={GoogleAnalyticsPage} />
      <Route path="/chase" component={ChasePage} />
      <Route path="/notes" component={NotesPage} />
      <Route path="/studio" component={StudioPage} />
      <Route path="/cyberstudio" component={CyberStudio} />
      <Route path="/clare" component={ClarePage} />
      <Route path="/clients" component={ClientsIndexPage} />
      <Route path="/client/:id" component={ClientByIdPage} />
      <Route path="/drv" component={DrVPage} />
      <Route path="/pura" component={PuraPage} />
      <Route path="/annorlunda" component={AnnorlundaPage} />
      <Route path="/teviot" component={TeviotPage} />
      <Route path="/client-treatments" component={ClientTreatments} />
      <Route path="/universal" component={UniversalPage} />
      <Route path="/lisa" component={LisaPage} />
      <Route path="/castle" component={CastlePage} />
      <Route path="/kathryn" component={KathrynPage} />
      <Route path="/no1sections" component={No1SectionsPage} />
      <Route path="/font-lab" component={FontLabPage} />
      <Route path="/unique" component={UniquePosts} />
      <Route path="/month-planner" component={MonthPlanner} />
      <Route path="/mens" component={Mens} />
      <Route path="/ninety-days" component={NinetyDays} />
      <Route path="/november-posts" component={NovemberPosts} />
      <Route path="/december-new" component={DecemberNew} />
      <Route path="/empower" component={Empower} />
      <Route path="/lux" component={Lux} />
      <Route path="/halloween-posts" component={HalloweenPosts} />
      <Route path="/vouchers" component={VouchersPage} />
      <Route path="/yet-to-post" component={YetToPost} />
      <Route path="/carousel" component={Home} />
      <Route path="/single-image" component={SingleImage} />
      <Route path="/stories" component={Stories} />
      <Route path="/presets" component={Presets} />
      <Route path="/captions" component={CaptionLibrary} />
      <Route path="/calendar" component={Calendar} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/approval" component={Approval} />
      <Route path="/submissions" component={Submissions} />
      <Route path="/before-after" component={BeforeAfterMaker} />
      <Route path="/reels" component={Reels} />
      <Route path="/video-overlay" component={VideoOverlay} />
      <Route path="/scheduler" component={Scheduler} />
      <Route path="/library" component={Library} />
      <Route path="/presets/bulk-connect/review" component={BulkConnectReview} />
      <Route path="/about" component={About} />
      <Route path="/about-me" component={AboutMe} />
      <Route path="/seamless-carousel" component={SeamlessCarousel} />
      <Route path="/background-builder" component={BackgroundBuilder} />
      <Route path="/highlight-covers" component={HighlightCovers} />
      <Route path="/selfie-carousels" component={SelfieCarousels} />
      <Route path="/ai-portrait-studio" component={AiPortraitStudio} />
      <Route path="/free-sample" component={FreeSample} />
      <Route path="/post-pack" component={PackReview} />
      <Route path="/comic" component={ComicPage} />
      <Route path="/dm-automations" component={DmAutomations} />
      <Route path="/intake" component={Intake} />
      <Route path="/dm-prompts" component={DmPrompts} />
      <Route path="/reel-scripts" component={ReelScripts} />
      <Route path="/bundle-builder" component={BundleBuilder} />
      <Route path="/bundle-requests" component={BundleRequestsDashboard} />
      <Route path="/client-reviews" component={ReviewsHub} />
      <Route path="/strategy-library" component={StrategyLibrary} />
      <Route path="/brand" component={Brand} />
      <Route path="/upload-schedule" component={UploadSchedule} />
      <Route path="/veo-video" component={VeoVideo} />
      <Route path="/bulk-carousel" component={BulkCarousel} />
      <Route path="/animated-carousels" component={AnimatedCarousels} />
      <Route path="/personal-page" component={PersonalPage} />
      <Route path="/meme" component={MemeGenerator} />
      <Route path="/quotes" component={QuoteGenerator} />
      <Route path="/bulk-stories" component={BulkStories} />
      <Route path="/csv-slide-carousel" component={CsvSlideCarousel} />
      <Route path="/stylish" component={Stylish} />
      <Route path="/client-stylish" component={ClientStylish} />
      <Route path="/getting-to-know-you" component={GettingToKnowYou} />
      <Route path="/editorial-posts" component={EditorialPosts} />
      <Route path="/preview" component={PreviewIndex} />
      <Route path="/settings" component={Settings} />
      <Route path="/approval-bundles" component={ApprovalBundles} />
      <Route path="/photo-review" component={PhotoReview} />
      <Route path="/content-generator" component={ContentGenerator} />
      <Route path="/csv-creator" component={CsvCreator} />
      <Route path="/client-portal-view" component={ClientPortalView} />
      <Route path="/blog" component={Blog} />
      <Route path="/broadcasts" component={Broadcasts} />
      <Route path="/reports" component={Reports} />
      <Route path="/social-wrapped" component={SocialWrapped} />
      <Route path="/showcase-builder" component={ShowcaseBuilder} />
      <Route path="/seamless-bulk" component={SeamlessBulk} />
      <Route path="/banner-tool" component={BannerTool} />
      <Route path="/newsletter-maker" component={NewsletterMaker} />
      <Route path="/adventcalendar" component={AdventCalendar} />
      <Route path="/about-me-studio" component={AboutMeStudio} />
      <Route path="/tweet-maker" component={TweetMaker} />
      <Route path="/perfect" component={Perfecter} />
      <Route path="/slideshow" component={Slideshow} />
      <Route path="/injectorreels" component={InjectorReels} />
      <Route path="/revenue-ideas" component={RevenueIdeas} />
      <Route path="/competitor" component={CompetitorScout} />
      <Route path="/audit" component={AuditPage} />
      <Route path="/news" component={News} />
      <Route path="/today" component={Today} />
      <Route path="/checklist" component={Checklist} />
      <Route path="/catch-up" component={CatchUpPlan} />
      <Route path="/resources" component={ResourceLibrary} />
<Route path="/health-check" component={HealthCheck} />
      <Route path="/homework" component={Homework} />
      <Route path="/reel-progress" component={ReelProgress} />
      <Route path="/reel-captioning" component={ReelCaptioning} />
      <Route path="/engaging-reels" component={EngagingReels} />
      <Route path="/reels-challenge-admin" component={ReelsChallengeAdmin} />
      <Route path="/bonus-content" component={BonusContent} />
<Route path="/client-bank" component={ClientBank} />
      <Route path="/reel-review" component={ReelReview} />
      <Route path="/annual" component={Annual} />
      <Route path="/equilibrium" component={Equilibrium} />
      <Route component={NotFound} />
    </Switch>
      );
}

function AppContent() {
  const [isClientApproval, clientApprovalParams] = useRoute("/client-approval/:token");
  const [isApprove, approveParams] = useRoute("/approve/:token");
  const [isPortal, portalParams] = useRoute("/portal/:token");
  const [isKnowMe, knowMeParams] = useRoute("/know-me/:token");
  const [isKnowMeShared] = useRoute("/know-me");
  const [isWelcome, welcomeParams] = useRoute("/welcome/:token");
  const [isTreatmentsForm] = useRoute("/treatments-form");
  const [isFontForm] = useRoute("/fontlab-form");
  const [isWebQ] = useRoute("/webquestionaire");
  const [isLtbhUpper] = useRoute("/LTBHFORM");
  const [isLtbhLower] = useRoute("/ltbhform");
  const [isOneela] = useRoute("/oneela");
  const [isBandMembers] = useRoute("/bandmembers");
  const [isSubmit, submitParams] = useRoute("/submit/:token");
  const [isClientQuestion] = useRoute("/clientquestion");
  const [isConnectGoogle] = useRoute("/connect-google");
  const [isShowcase, showcaseParams] = useRoute("/showcase/:token");
  const [isMetaOAuth] = useRoute("/oauth/meta/result");
  const [isCanvaOAuth] = useRoute("/oauth/canva/result");
  const [isGoogleOAuth] = useRoute("/oauth/google/result");
  const [isOnboardSuccess, onboardSuccessParams] = useRoute("/onboard/:token/success");
  const [isOnboardChoose, onboardChooseParams] = useRoute("/onboard/:token/choose-page");
  const [isOnboard, onboardParams] = useRoute("/onboard/:token");
  const [isPrivacy] = useRoute("/privacy");
  const [isPrizes] = useRoute("/prizes");
  const [isDecWheel] = useRoute("/decwheel");
  const [isRyderShare, ryderShareParams] = useRoute("/ryderclinic/:token");
  const [isSalesDashboard] = useRoute("/salesdashboard");
  const [isSalesSignup] = useRoute("/signup");
  const [isLinkStats] = useRoute("/linkstats");
  const [isHammeredSales] = useRoute("/hammeredsales");
  const [isHammeredProposal18] = useRoute("/hammeredproposal18");
  const [isHammeredProposal] = useRoute("/hammeredproposal");
  const [isFreehouseSales] = useRoute("/freehousesales");
  const [isFreehouseProposal18] = useRoute("/freehouseproposal18");
  const [isFreehouseProposal] = useRoute("/freehouseproposal");
  const [isSalesProposal] = useRoute("/salesproposal");
  const [isJoinGroup] = useRoute("/joingroup");
  const [isTerms] = useRoute("/terms");
  const [isDataDeletion] = useRoute("/data-deletion");
  const [isBulkTemplates] = useRoute("/bulk-import-templates");
  const [isPodcast] = useRoute("/podcast");
  const [isCompetition] = useRoute("/competition");
  const [isAboutPage] = useRoute("/about");
  const [isBlogPublic] = useRoute("/socialmediasister");
  const [isRantPublic, rantPublicParams] = useRoute("/rant/:id");
  const [isBundle, bundleParams] = useRoute("/bundle/:token");
  const [isFounderSignup] = useRoute("/founder-signup");
    const [isNinetyNineClub] = useRoute("/99club");
    const [isPublicRants] = useRoute("/rants");
    const [isCoffee] = useRoute("/coffee");
    const [isFreeCall] = useRoute("/freecall");
    const [isLanding] = useRoute("/landing");
    const [isBf26] = useRoute("/blackfriday26");
    const [isHammeredBf] = useRoute("/hammeredblackfriday");
    const [isHammeredBfAlt] = useRoute("/blackfridayhammered");
    const [isDailyFive] = useRoute("/dailytasks");
    const [isReelsOnWheels] = useRoute("/reels-on-wheels");
  const [isFounderWelcome] = useRoute("/founder-welcome");
  const [isTrialBundle] = useRoute("/trialbundle");
  const [isContentPreview, contentPreviewParams] = useRoute("/preview/:clientSlug");
  const [isClientBankView, clientBankViewParams] = useRoute("/bank/:clientSlug");
  const [isReelPlanner, reelPlannerParams] = useRoute("/reel/:clientSlug");
  const [isSamplePublic, samplePublicParams] = useRoute("/sample/:slug");
  const [isSampleRequest] = useRoute("/getmysample");
  const [isPackPublic, packPublicParams] = useRoute("/pack/:slug");
  const [isPackOrder] = useRoute("/getmyposts");
  const [isOver50] = useRoute("/over50");
  const [isPhotoshoot] = useRoute("/photoshoot");
  const [isXmasShoot] = useRoute("/xmasshoot");
  const [isPhotoBundles] = useRoute("/photobundles");
  const [isInClinic] = useRoute("/inclinic");
  const [isPhotoShop] = useRoute("/photoshop");
  const [isBfDec] = useRoute("/bfdec");
  const [isDecNew] = useRoute("/decnew");
  const [isVoucherOrder] = useRoute("/voucher-order");
  const [isVoucherCollect, voucherCollectParams] = useRoute("/voucher-collect/:slug");
  const [isShop] = useRoute("/shop");
  const [isSecretShop] = useRoute("/secretshop");
  const [isPhotosView, photosParams] = useRoute("/photos/:token");
  const [isTenFreeForm] = useRoute("/10freeposts");
  const [isPremiumFreebies] = useRoute("/premiumfreebies");
  const [isXmasFreebies] = useRoute("/xmasfreebies");
  const [isHammeredFreebies] = useRoute("/hammeredfreebies");
  const [isHammeredFreebiesAlt] = useRoute("/hammeredfreeies"); // old spelling still works
  const [isFreehouseFreebiesOld] = useRoute("/freehousefreebies");
  const [isFreeholdFreebies] = useRoute("/freeholdfreebies");
  const isFreehouseFreebies = isFreehouseFreebiesOld || isFreeholdFreebies;
  const [isClubPortal, clubParams] = useRoute("/club/:token");
  const [isClubBare] = useRoute("/club");
  const [isKirstyDove] = useRoute("/kirstydove");
  const [isVanessaTest] = useRoute("/vanessatest");
  const [isYoureInvited] = useRoute("/youreinvited");
  const [isSmsKirsty] = useRoute("/smskirsty");
  const [isKirstyProposal] = useRoute("/kirstyproposal");
  const [isJillSocialProposal] = useRoute("/jillsocialproposal");
  const [isJillProp] = useRoute("/jillprop");
  const [isTrpCollab] = useRoute("/trpcollab");
  const [isTrpToolsPage] = useRoute("/trptoolspage");
  const [isTrpContract] = useRoute("/trpcontract");
  const [isOneelaProposal] = useRoute("/oneelaproposal");
  const [isAnilaProposal] = useRoute("/anilaproposal");
  const [isTrpFeed] = useRoute("/trpfeed");
  const [isTrpSuite] = useRoute("/trpmarketingsuite");
  const [isTrpFront] = useRoute("/trpsuite");
  const [isSocialsJillClient] = useRoute("/socialsjillclienttab");
  const [isSocialsJillClientCaps] = useRoute("/Socialsjillclienttab");
  const [isSuitsCrm] = useRoute("/suitscrm");
  const [isTenFreePublic, tenFreeParams] = useRoute("/10free/:slug");
  const [isYearPass, yearPassParams] = useRoute("/yearpass/:token");
  const [isNo1Client] = useRoute("/no1bodypostsready");
  const [isNo1Feed] = useRoute("/no1feed");
  const [isContentGenerator] = useRoute("/content-generator");
  const [location] = useLocation();
  const isSplash = location === "/";
  const isChoose = location === "/choose";
  const isHammered = location === "/hammered";
  const isFreehouse = location === "/freehouse";
  const isSuitsHome = location === "/suits";
  const isTipsHome = location === "/tips";
  const isLtbhHome = location === "/ltbh";
  const isRatm = location.toLowerCase() === "/warwithinabreath";
  const isTailored = location.toLowerCase() === "/tailored";
  const isTailoredForm = location.toLowerCase() === "/tailoredform";
  const isVeryVanessa = location.toLowerCase() === "/veryvanessa";
  const isVvAuditForm = location.toLowerCase() === "/vvaudit";
  const isLtbhPerson = location.startsWith("/ltbh_") && location.length > 6;

  if (isMetaOAuth) {
    return <MetaOAuthResult />;
  }
  if (isCanvaOAuth) {
    return <CanvaOAuthResult />;
  }
  if (isGoogleOAuth) {
    return <GoogleOAuthResult />;
  }
  if (isKnowMeShared) {
    return <KnowMePublic />;
  }
  if (isTreatmentsForm) {
    return <TreatmentsForm />;
  }
  if (isFontForm) {
    return <FontLabForm />;
  }
  if (isWebQ) {
    return <WebQuestionaire />;
  }
  if (isLtbhUpper || isLtbhLower) {
    return <LtbhForm />;
  }
  if (isOneela) {
    return <OneelaForm />;
  }
  if (isBandMembers) {
    return <LtbhMembers />;
  }
  if (isWelcome && welcomeParams?.token) {
    return <Welcome token={welcomeParams.token} />;
  }
  if (isKnowMe && knowMeParams?.token) {
    return <KnowMePublic token={knowMeParams.token} />;
  }
  if (isPortal && portalParams?.token) {
    return <LightPage><ClientPortal token={portalParams.token} /></LightPage>;
  }
  if (isSubmit && submitParams?.token) {
    return <SubmitBeforeAfter token={submitParams.token} />;
  }
  if (isClientQuestion) {
    return <ClientQuestion />;
  }
  if (isConnectGoogle) {
    return <ConnectGooglePage />;
  }
  if (isShowcase && showcaseParams?.token) {
    return <ShowcasePlayer token={showcaseParams.token} />;
  }
  if (isClientApproval && clientApprovalParams?.token) {
    return <LightPage><ClientApproval token={clientApprovalParams.token} /></LightPage>;
  }
  if (isApprove && approveParams?.token) {
    return <LightPage><ApprovePublic token={approveParams.token} /></LightPage>;
  }
  if (isOnboardSuccess && onboardSuccessParams?.token) {
    return <OnboardSuccess />;
  }
  if (isOnboardChoose && onboardChooseParams?.token) {
    return <OnboardChoosePage token={onboardChooseParams.token} />;
  }
  if (isOnboard && onboardParams?.token) {
    return <Onboard token={onboardParams.token} />;
  }
  if (isAboutPage) {
    return <AboutPublic />;
  }
  if (isBlogPublic) {
    return <BlogPublic />;
  }
  if (isRantPublic && rantPublicParams?.id) {
    return <RantPublic id={rantPublicParams.id} />;
  }
  if (isSplash) {
    return <Splash />;
  }
  if (isChoose) {
    return <ChooseBusiness />;
  }
  if (isHammered) {
    return <HammeredHome />;
  }
  if (isSuitsHome) {
    return <SuitsHome />;
  }
  if (isRatm) {
    return <Ratm />;
  }
  if (isTailored) {
    return <TailoredHome />;
  }
  if (isVeryVanessa) {
    return <VeryVanessaHome />;
  }
  if (isVvAuditForm) {
    return <VvAuditRequest />;
  }
  if (isTailoredForm) {
    return <TrpForm />;
  }
  if (isLtbhHome) {
    return <LtbhHome />;
  }
  if (isLtbhPerson) {
    return <LtbhPerson slug={location.slice(6)} />;
  }
  if (isTipsHome) {
    return <TipsHacksHome />;
  }
  if (isFreehouse) {
    return <FreehouseHome />;
  }
  if (isPrivacy) {
    return <Privacy />;
  }
  if (isPrizes) {
    return <Prizes />;
  }
  if (isDecWheel) {
    return <DecWheel />;
  }
  if (isRyderShare && ryderShareParams?.token) {
    return <RyderDashboard shareToken={ryderShareParams.token} />;
  }
  if (isSalesDashboard) {
    return <SalesDashboard />;
  }
  if (isSalesSignup) {
    return <SalesSignup />;
  }
  if (isLinkStats) {
    return <LinkStats />;
  }
  if (isHammeredSales) {
    return <HammeredSales />;
  }
  if (isHammeredProposal18) {
    return <HammeredProposal18 />;
  }
  if (isHammeredProposal) {
    return <HammeredProposal />;
  }
  if (isFreehouseSales) {
    return <FreehouseSales />;
  }
  if (isFreehouseProposal18) {
    return <FreehouseProposal18 />;
  }
  if (isFreehouseProposal) {
    return <FreehouseProposal />;
  }
  if (isSalesProposal) {
    return <SalesProposal />;
  }
  if (isJoinGroup) {
    return <JoinGroup />;
  }
  if (isTerms) {
    return <Terms />;
  }
  if (isDataDeletion) {
    return <DataDeletion />;
  }
  if (isBulkTemplates) {
    return <BulkImportTemplates />;
  }
  if (isPodcast) {
    return <Podcast />;
  }
  if (isCompetition) {
    return <Competition />;
  }
  if (isBundle && bundleParams?.token) {
    return <BundlePreview token={bundleParams.token} />;
  }
  if (isFounderSignup) {
    return <FounderSignup />;
  }
    if (isNinetyNineClub) {
          return <NinetyNineClub />;
    }
    if (isPublicRants) {
          return <PublicRants />;
    }
    if (isCoffee) {
          return <Coffee />;
    }
    if (isFreeCall) {
          return <FreeCall />;
    }
    if (isLanding) {
          return <Landing />;
    }
    if (isBf26) {
          return <BlackFriday26 />;
    }
    if (isHammeredBf || isHammeredBfAlt) {
          return <HammeredBlackFriday />;
    }
    if (isDailyFive) {
          return <DailyFive />;
    }
    if (isReelsOnWheels) {
          return <ReelsOnWheels />;
    }
  if (isFounderWelcome) {
    return <FounderWelcome />;
  }
  if (isTrialBundle) {
    return <BundleRequest />;
  }
  if (isContentPreview && contentPreviewParams?.clientSlug) {
    return <ContentPreview clientSlug={contentPreviewParams.clientSlug} />;
  }
  if (isClientBankView && clientBankViewParams?.clientSlug) {
    return <ClientBankView clientSlug={clientBankViewParams.clientSlug} />;
  }
  if (isReelPlanner && reelPlannerParams?.clientSlug) {
    return <ReelPlanner clientSlug={reelPlannerParams.clientSlug} />;
  }
  if (isNo1Client) {
    return <PackPublic slug="no1-body-sculpting-posts" />;
  }
  if (isNo1Feed) {
    return <No1Feed />;
  }
  if (isPackOrder) {
    return <PackOrder />;
  }
  if (isOver50) {
    return <Over50 />;
  }
  if (isSecretShop) {
    return <SecretShop />;
  }
  if (isShop) {
    return <Shop />;
  }
  if (isPhotoshoot) {
    return <Photoshoot />;
  }
  if (isXmasShoot) {
    return <XmasShoot />;
  }
  if (isPhotoBundles) {
    return <PhotoBundles />;
  }
  if (isInClinic) {
    return <PhotoBundles />;
  }
  if (isPhotoShop) {
    return <PhotoShop />;
  }
  if (isBfDec) {
    return <BfDec />;
  }
  if (isDecNew) {
    return <DecNew />;
  }
  if (isVoucherOrder) {
    return <VoucherOrder />;
  }
  if (isVoucherCollect && voucherCollectParams?.slug) {
    return <VoucherCollect slug={voucherCollectParams.slug} />;
  }
  // DECEMBER BUNDLE private portals, made from the person's first name: /vanessadecbundle, /vanessa2decbundle
  const bfdecSlug = /^\/([a-z0-9]+decbundle)$/.exec(location)?.[1];
  if (bfdecSlug) {
    return <BfDecView slug={bfdecSlug} />;
  }
  // CYBERSUITE CHRISTMAS SHOOT private links, made from the person's first name: /vanessaxmas, /vanessa2xmas
  const xmasSlug = /^\/([a-z0-9]+xmas)$/.exec(location)?.[1];
  if (xmasSlug) {
    return <XmasShootView slug={xmasSlug} />;
  }
  // PHOTO BUNDLES private links, made from the person's first name: /vanessasnaps, /vanessa2snaps
  const snapsSlug = /^\/([a-z0-9]+snaps)$/.exec(location)?.[1];
  if (snapsSlug) {
    return <PhotoBundlesView slug={snapsSlug} />;
  }
  if (isPhotosView && photosParams?.token) {
    return <PhotosView token={photosParams.token} />;
  }
  if (isTenFreeForm) {
    window.location.replace(`${(import.meta.env.BASE_URL || "/").replace(/\/$/, "")}/premiumfreebies`);
    return null;
  }
  if (isPremiumFreebies) {
    return <TenFreePosts premium />;
  }
  if (isXmasFreebies) {
    return <TenFreePosts premium xmas />;
  }
  if (isHammeredFreebies || isHammeredFreebiesAlt) {
    return <HammeredFreebies />;
  }
  if (isFreehouseFreebies) {
    return <FreehouseFreebies />;
  }
  if (isClubBare) {
    return (
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "80px 24px", fontFamily: "'League Spartan',sans-serif" }}>
        <div style={{ letterSpacing: ".26em", fontSize: 12, fontWeight: 900, textTransform: "uppercase" }}>Social Media Sister</div>
        <h1 style={{ fontWeight: 900, textTransform: "uppercase", fontSize: 44, lineHeight: 0.95, margin: "18px 0" }}>Your club link is <span style={{ color: "#ff1f8e" }}>private</span></h1>
        <p style={{ fontSize: 18, lineHeight: 1.4 }}>Each member has their own link, so this page on its own has nothing to show. Please use the link I sent you, or message me and I will send it again.</p>
      </div>
    );
  }
  if (isKirstyDove) return <ClubPortal token="kirstydove" />;
  if (isVanessaTest) return <ClubPortal token="vanessatest" />;
  if (isYoureInvited) return <ClubInvite />;
  if (isSmsKirsty) return <SmsKirsty />;
  if (isKirstyProposal) return <KirstyProposal />;
  if (isJillSocialProposal) return <JillSocialProposal />;
  if (isJillProp) return <JillProp />;
  if (isTrpCollab) return <TrpCollab />;
  if (isTrpToolsPage) return <TrpToolsPage />;
  if (isTrpContract) return <TrpContract />;
  if (isOneelaProposal || isAnilaProposal) return <OneelaProposal />;
  if (isTrpSuite) return <TrpMarketingSuite />;
  if (location === "/trpleadmagnetdemo") return <TrpMagnetDemo />;
  { const mSlug = MAGNET_DOCS.find((d) => d.slug && location === `/${d.slug}`)?.slug; if (mSlug) return <TrpMagnetLanding slug={mSlug} />; }
  if (isTrpFront) return <TrpSuite />;
  if (isTrpFeed) return <TrpFeed />;
  if (isSocialsJillClient || isSocialsJillClientCaps) return <SocialsJillClient />;
  if (isSuitsCrm) return <SuitsCrmPage />;
  if (isClubPortal && clubParams?.token) {
    return <ClubPortal token={clubParams.token} />;
  }
  if (isYearPass && yearPassParams?.token) {
    return <YearPass token={yearPassParams.token} />;
  }
  if (isTenFreePublic && tenFreeParams?.slug) {
    return <TenFreePublic slug={tenFreeParams.slug} />;
  }
  if (isPackPublic && packPublicParams?.slug) {
    return <PackPublic slug={packPublicParams.slug} />;
  }
  if (isSampleRequest) {
    return <SampleRequest />;
  }
  if (isSamplePublic && samplePublicParams?.slug) {
    return <SamplePublic slug={samplePublicParams.slug} />;
  }
  if (isContentGenerator) {
    return <ContentGenerator />;
  }

  return (
    <>
      <ScrollToTop />
      <AuthGate><ProtectedRouter /></AuthGate>
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppContent />
        </WouterRouter>
        <Toaster richColors position="top-center" />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
export default App;
