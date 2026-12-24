import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	accountId: "1f5d9146fc549e6d02c199622d6da27e",
	worker: {
		name: "profile-header",
		compatibilityDate: "2026-12-01",
		entrypoint: "index.js",
		workersDev: false,
		previewUrls: false,
		assets: {
			runWorkerFirst: true,
		},
		domains: [
			"profile.nesszerra.xyz",
		],
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
