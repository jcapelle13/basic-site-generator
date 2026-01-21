import { App, Editor, MarkdownView, Modal, Notice, Plugin, ReferenceCache, TFile, Workspace } from 'obsidian';
import { DEFAULT_SETTINGS, MyPluginSettings, SampleSettingTab } from "./settings";
const wikilinks = require("markdown-it-wikilinks")();
const md = require("markdown-it")().use(wikilinks)
// Remember to rename these classes and interfaces!

export default class BasicSiteGen extends Plugin {


	async renderPage(page: TFile): Promise<TFile> {
		console.log(page);
		if (page.extension == "md") {
			new Notice(`Generating page: ${page.basename}`);
			let pageContent: string = await this.app.vault.read(page)
			console.log(md.render(pageContent))

		}
		return page;
	}

	async renderPages(pages: Array<TFile>): Promise<Array<Promise<TFile>>> {
		let rendered = new Array<Promise<TFile>>();
		for (let index = 0; index < pages.length; index++) {
			const currentPage = pages[index];
			if (typeof currentPage != "undefined") {
				rendered.push(this.renderPage(currentPage))
			}

		}
		return rendered
	}

	async generateSite(rootPage?: TFile) {
		let visited = new Array<TFile>()
		if (typeof rootPage == "undefined") {
			let current_page = this.app.workspace.getActiveFile();
			if (!current_page) {
				console.log("No Active file!")
				return
			}
			rootPage = current_page
		}
		visited.push(rootPage)
		for (let i = 0; i < visited.length; i++) {
			const currentPage = visited[i];
			console.log(visited.length)
			if (typeof currentPage == "undefined") {
				console.log("Something went bad!");
				break;
			}
			let links = new Array<ReferenceCache>();
			let fileCache = this.app.metadataCache.getFileCache(currentPage);
			if (!fileCache || typeof fileCache == "undefined") {
				continue
			}
			if (typeof fileCache?.links != "undefined") {
				console.log("Adding links!")
				links = links.concat(fileCache.links)
			}
			if (typeof fileCache?.embeds != "undefined") {
				console.log("Adding embeds!")
				links = links.concat(fileCache.embeds)
			}
			for (let j = 0; j < links.length; j++) {
				let link = links[j];
				if (typeof link != "undefined") {
					const linkFile = this.app.metadataCache.getFirstLinkpathDest(link.link, currentPage.path)
					if (linkFile && !visited.contains(linkFile)) {
						visited.push(linkFile)
					}
				}

			}
		}
		let renderedPages = await Promise.all(await this.renderPages(visited))

	}

	settings: MyPluginSettings;
	async onload() {
		await this.loadSettings();
		console.log("Loading the plugin...")
		// This creates an icon in the left ribbon.
		this.addRibbonIcon('dice', 'BSG - Generate', (evt: MouseEvent) => {
			// Called when the user clicks the icon.
			this.generateSite();
		});

		// This adds a status bar item to the bottom of the app. Does not work on mobile apps.
		// This adds a simple command that can be triggered anywhere
		this.addCommand({
			id: 'generate-page',
			name: 'Generate Basic Page',
			callback: () => {
				this.generateSite();
			}
		});
		// This adds an editor command that can perform some operation on the current editor instance
		this.addCommand({
			id: 'replace-selected',
			name: 'Replace selected content',
			editorCallback: (editor: Editor, view: MarkdownView) => {
				editor.replaceSelection('Sample editor command');
			}
		});
		// This adds a complex command that can check whether the current state of the app allows execution of the command
		this.addCommand({
			id: 'open-modal-complex',
			name: 'Open modal (complex)',
			checkCallback: (checking: boolean) => {
				// Conditions to check
				const markdownView = this.app.workspace.getActiveViewOfType(MarkdownView);
				if (markdownView) {
					// If checking is true, we're simply "checking" if the command can be run.
					// If checking is false, then we want to actually perform the operation.
					if (!checking) {
						new SampleModal(this.app).open();
					}

					// This command will only show up in Command Palette when the check function returns true
					return true;
				}
				return false;
			}
		});

		// This adds a settings tab so the user can configure various aspects of the plugin
		this.addSettingTab(new SampleSettingTab(this.app, this));

		// If the plugin hooks up any global DOM events (on parts of the app that doesn't belong to this plugin)
		// Using this function will automatically remove the event listener when this plugin is disabled.
		this.registerDomEvent(document, 'click', (evt: MouseEvent) => {
			new Notice("Click");
		});

		// When registering intervals, this function will automatically clear the interval when the plugin is disabled.
		this.registerInterval(window.setInterval(() => console.log('setInterval'), 5 * 60 * 1000));

	}

	async onunload() {
		console.log("Unloading...")
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<MyPluginSettings>);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}

class SampleModal extends Modal {
	constructor(app: App) {
		super(app);
	}

	onOpen() {
		let { contentEl } = this;
		contentEl.setText('Woah!');
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}
