import { env } from "cloudflare:workers";
import showcase from "../../protected/showcase.html?raw";
import sealed from "../../protected/program-r5109.sealed?raw";
import queueManager from "../../lib/queue-manager.js?raw";
import queueEmbedded from "../../lib/queue-embedded.js?raw";
import accountStorage from "../../lib/account-storage.js?raw";
import storeDirectory from "../../lib/store-directory.js?raw";
import managerTabs from "../../lib/manager-tabs.js?raw";
import protectionDefaults from "../../lib/protection-defaults.js?raw";
import productKnowledge from "../../lib/product-knowledge.js?raw";
import maintenancePresentation from "../../lib/maintenance-presentation.js?raw";
import protectionTaxRules from "../../lib/protection-tax-rules.js?raw";
import protectionTax from "../../lib/protection-tax.js?raw";
import vehicleWorkflow from "../../lib/vehicle-workflow.js?raw";
import vinCapture from "../../lib/vin-capture.js?raw";
import customerPersonalization from "../../lib/customer-personalization.js?raw";
import group1Logo from "../../lib/group1-logo.js?raw";
import dealershipBranding from "../../lib/dealership-branding.js?raw";
import dealershipWorkflow from "../../lib/dealership-workflow.js?raw";
import usedCoverage from "../../lib/used-coverage.js?raw";
import vehiclePhoto from "../../lib/vehicle-photo.js?raw";
import vehiclePhotoLibrary from "../../lib/vehicle-photo-library.js?raw";
import vehiclePhotoResolver from "../../lib/vehicle-photo-resolver.js?raw";
import vehiclePhotoBlend from "../../lib/vehicle-photo-blend.js?raw";
import openingCover from "../../lib/opening-cover.js?raw";
import presentationHeader from "../../lib/presentation-header.js?raw";
import customerTheme from "../../lib/customer-theme.js?raw";
import customerWindow from "../../lib/customer-window.js?raw";
import controllerMain from "../../lib/controller-main.js?raw";
import managerLayout from "../../lib/manager-layout.js?raw";
import managerCommand from "../../lib/manager-command.js?raw";
import managerCommandStyles from "../../lib/manager-command.css?raw";
import darwinReference from "../../lib/darwin-reference.js?raw";
import managerWorkspace from "../../lib/manager-workspace.js?raw";
import workspaceTheme from "../../lib/workspace-theme.js?raw";
import queueCompactBridge from "../../lib/queue-compact-bridge.js?raw";
import capturedPayment from "../../lib/captured-payment.js?raw";
import productAvailability from "../../lib/product-availability.js?raw";
import privateContactResolver from "../../lib/private-contact-resolver.js?raw";
import privateContactsUI from "../../lib/private-contacts-ui.js?raw";
import managerReleases from "../../lib/manager-releases.js?raw";
import privateContactSeed from "../../protected/private-contacts.json?raw";
import { portal } from "../../lib/membership.mjs";
import { createHostedProgramLoader } from "../../lib/hosted-program.mjs";

export const dynamic = "force-dynamic";

async function handle(request: Request) {
  const bindings = { ...env, PRIVATE_CONTACT_SEED: privateContactSeed } as typeof env & { PROGRAM_R5109_KEY?: string; AUTO_DEV_API_KEY?: string; IMAGIN_CUSTOMER_KEY?: string; IMAGIN_IMAGE_FILE_TYPE?: string };
  // Manager is the main screen. A clean customer window projects the preserved
  // deck and menu; owner tools and account access stay scoped.
  const getProgram = createHostedProgramLoader({
    sealed, secret: bindings.PROGRAM_R5109_KEY, queueManager, queueEmbedded, accountStorage, storeDirectory, managerTabs,
    protectionDefaults, productKnowledge, maintenancePresentation, protectionTaxRules, protectionTax, vehicleWorkflow,
    vinCapture, customerPersonalization, group1Logo, dealershipBranding, dealershipWorkflow, usedCoverage, vehiclePhoto, vehiclePhotoLibrary, vehiclePhotoResolver, vehiclePhotoBlend, openingCover, presentationHeader, customerTheme,
    customerWindow, controllerMain, managerLayout, managerWorkspace, workspaceTheme, queueCompactBridge, productAvailability, capturedPayment, privateContactResolver, privateContactsUI, managerReleases, darwinReference,
    managerCommand: "globalThis.VXManagerCommandCSS = " + JSON.stringify(managerCommandStyles) + ";\n" + managerCommand,
  });
  return await portal(request, bindings, getProgram, showcase) ?? new Response("Page unavailable", {status: 404,
    headers: {"Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow"}});
}

export { handle as GET, handle as HEAD, handle as POST };
