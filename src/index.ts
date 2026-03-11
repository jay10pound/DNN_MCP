#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { DnnClient } from "./dnn-client.js";

const DNN_BASE_URL = process.env.DNN_BASE_URL;
const DNN_USERNAME = process.env.DNN_USERNAME;
const DNN_PASSWORD = process.env.DNN_PASSWORD;

if (!DNN_BASE_URL || !DNN_USERNAME || !DNN_PASSWORD) {
  console.error(
    "Missing required environment variables: DNN_BASE_URL, DNN_USERNAME, DNN_PASSWORD"
  );
  process.exit(1);
}

const client = new DnnClient({
  baseUrl: DNN_BASE_URL,
  username: DNN_USERNAME,
  password: DNN_PASSWORD,
});

const server = new McpServer({
  name: "dnn-mcp",
  version: "1.0.0",
  description: "MCP server for DNN (DotNetNuke) 10.0 instance management",
});

// ─── Pages ───────────────────────────────────────────────────────────────────

server.tool(
  "dnn_search_pages",
  "Search for pages in the DNN site by keyword or list pages under a parent",
  {
    searchKey: z.string().optional().describe("Search keyword to filter pages"),
    parentId: z.number().optional().describe("Parent page ID (-1 for root)"),
  },
  async ({ searchKey, parentId }) => {
    const result = await client.getPages(parentId ?? -1, searchKey ?? "");
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_get_page",
  "Get detailed information about a specific page by its ID",
  {
    pageId: z.number().describe("The Tab/Page ID"),
  },
  async ({ pageId }) => {
    const result = await client.getPageDetails(pageId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_create_page",
  "Create a new page in the DNN site",
  {
    name: z.string().describe("Page name"),
    parentId: z.number().optional().describe("Parent page ID (-1 for root)"),
    url: z.string().optional().describe("Page URL slug"),
    includeInMenu: z.boolean().optional().describe("Whether to include in navigation menu"),
  },
  async ({ name, parentId, url, includeInMenu }) => {
    const result = await client.createPage({ name, parentId, url, includeInMenu });
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_delete_page",
  "Delete a page (moves to recycle bin)",
  {
    pageId: z.number().describe("The Tab/Page ID to delete"),
  },
  async ({ pageId }) => {
    const result = await client.deletePage(pageId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_get_page_modules",
  "List all modules on a specific page",
  {
    pageId: z.number().describe("The Tab/Page ID"),
  },
  async ({ pageId }) => {
    const result = await client.getPageModules(pageId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Users ───────────────────────────────────────────────────────────────────

server.tool(
  "dnn_search_users",
  "Search for users in the DNN site",
  {
    searchText: z.string().optional().describe("Search text to filter users"),
    pageIndex: z.number().optional().describe("Page index (0-based)"),
    pageSize: z.number().optional().describe("Number of results per page"),
  },
  async ({ searchText, pageIndex, pageSize }) => {
    const result = await client.getUsers(
      searchText ?? "",
      pageIndex ?? 0,
      pageSize ?? 25
    );
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_get_user",
  "Get detailed information about a specific user",
  {
    userId: z.number().describe("The User ID"),
  },
  async ({ userId }) => {
    const result = await client.getUserById(userId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_create_user",
  "Create a new user account",
  {
    firstName: z.string().describe("First name"),
    lastName: z.string().describe("Last name"),
    email: z.string().describe("Email address"),
    username: z.string().describe("Username"),
    password: z.string().describe("Password"),
    authorize: z.boolean().optional().describe("Whether to authorize the user immediately"),
  },
  async ({ firstName, lastName, email, username, password, authorize }) => {
    const result = await client.createUser({
      firstName,
      lastName,
      email,
      username,
      password,
      authorize,
    });
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_update_user",
  "Update an existing user's basic info",
  {
    userId: z.number().describe("The User ID"),
    firstName: z.string().optional().describe("New first name"),
    lastName: z.string().optional().describe("New last name"),
    displayName: z.string().optional().describe("New display name"),
    email: z.string().optional().describe("New email address"),
  },
  async ({ userId, firstName, lastName, displayName, email }) => {
    const result = await client.updateUser({
      userId,
      firstName,
      lastName,
      displayName,
      email,
    });
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Roles ───────────────────────────────────────────────────────────────────

server.tool(
  "dnn_get_roles",
  "List security roles in the DNN site",
  {
    groupId: z.number().optional().describe("Role group ID (-1 for all)"),
    keyword: z.string().optional().describe("Filter roles by keyword"),
  },
  async ({ groupId, keyword }) => {
    const result = await client.getRoles(groupId ?? -1, keyword ?? "");
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_create_role",
  "Create a new security role",
  {
    name: z.string().describe("Role name"),
    description: z.string().optional().describe("Role description"),
    isPublic: z.boolean().optional().describe("Whether the role is public"),
    groupId: z.number().optional().describe("Role group ID"),
  },
  async ({ name, description, isPublic, groupId }) => {
    const result = await client.createRole({ name, description, isPublic, groupId });
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_add_user_to_role",
  "Add a user to a security role",
  {
    userId: z.number().describe("The User ID"),
    roleId: z.number().describe("The Role ID"),
  },
  async ({ userId, roleId }) => {
    const result = await client.addUserToRole(userId, roleId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_remove_user_from_role",
  "Remove a user from a security role",
  {
    userId: z.number().describe("The User ID"),
    roleId: z.number().describe("The Role ID"),
  },
  async ({ userId, roleId }) => {
    const result = await client.removeUserFromRole(userId, roleId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Extensions ──────────────────────────────────────────────────────────────

server.tool(
  "dnn_get_extensions",
  "List installed extensions/packages in the DNN site",
  {
    packageType: z
      .string()
      .optional()
      .describe("Filter by package type (e.g. 'Module', 'Skin', 'Auth_System')"),
  },
  async ({ packageType }) => {
    const result = await client.getInstalledExtensions(packageType ?? "");
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Site Settings ───────────────────────────────────────────────────────────

server.tool(
  "dnn_get_site_settings",
  "Get the site-wide settings for the DNN instance",
  {},
  async () => {
    const result = await client.getSiteSettings();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_update_site_setting",
  "Update a specific site setting",
  {
    key: z.string().describe("Setting key"),
    value: z.string().describe("New value"),
  },
  async ({ key, value }) => {
    const result = await client.updateSiteSetting(key, value);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_get_site_info",
  "Get portal/site information including name, logo, and configuration",
  {},
  async () => {
    const result = await client.getSiteInfo();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Search ──────────────────────────────────────────────────────────────────

server.tool(
  "dnn_search",
  "Search the DNN site content",
  {
    query: z.string().describe("Search query"),
    pageIndex: z.number().optional().describe("Page index (0-based)"),
    pageSize: z.number().optional().describe("Results per page"),
  },
  async ({ query, pageIndex, pageSize }) => {
    const result = await client.search(query, pageIndex ?? 0, pageSize ?? 10);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── SQL ─────────────────────────────────────────────────────────────────────

server.tool(
  "dnn_run_sql",
  "Run a SQL query against the DNN database (requires Host/Superuser permissions). Use with caution.",
  {
    query: z.string().describe("SQL query to execute"),
  },
  async ({ query }) => {
    const result = await client.runSqlQuery(query);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Task Scheduler ──────────────────────────────────────────────────────────

server.tool(
  "dnn_get_schedule_items",
  "List all scheduled tasks in the DNN instance",
  {},
  async () => {
    const result = await client.getScheduleItems();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_run_schedule_item",
  "Trigger a scheduled task to run immediately",
  {
    scheduleId: z.number().describe("The Schedule ID"),
  },
  async ({ scheduleId }) => {
    const result = await client.runScheduleItem(scheduleId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Themes ──────────────────────────────────────────────────────────────────

server.tool(
  "dnn_get_themes",
  "List available themes/skins for the DNN site",
  {
    level: z
      .number()
      .optional()
      .describe("Theme level: 1=Host, 2=Site (default: 2)"),
  },
  async ({ level }) => {
    const result = await client.getThemes(level ?? 2);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Recycle Bin ─────────────────────────────────────────────────────────────

server.tool(
  "dnn_get_deleted_pages",
  "List pages in the recycle bin",
  {},
  async () => {
    const result = await client.getDeletedPages();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_restore_page",
  "Restore a deleted page from the recycle bin",
  {
    pageId: z.number().describe("The Tab/Page ID to restore"),
  },
  async ({ pageId }) => {
    const result = await client.restorePage(pageId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Security ────────────────────────────────────────────────────────────────

server.tool(
  "dnn_get_security_settings",
  "Get the security/login settings for the DNN site",
  {},
  async () => {
    const result = await client.getSecuritySettings();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Server Info ─────────────────────────────────────────────────────────────

server.tool(
  "dnn_get_server_info",
  "Get DNN server information (framework version, OS, database, etc.)",
  {},
  async () => {
    const result = await client.getServerInfo();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_get_log_files",
  "List available log files from the DNN server",
  {},
  async () => {
    const result = await client.getLogFiles();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Module Content Extraction ───────────────────────────────────────────────

server.tool(
  "dnn_get_module_content",
  "Get the published HTML content for a specific module by its ModuleID. Queries the HtmlText table directly.",
  {
    moduleId: z.number().describe("The Module ID"),
  },
  async ({ moduleId }) => {
    const result = await client.getModuleContent(moduleId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_get_page_content",
  "Get all module content for a page — returns each module's title, type, pane, order, and HTML content in one structured response. Ideal for content migration.",
  {
    pageId: z.number().describe("The Tab/Page ID"),
  },
  async ({ pageId }) => {
    const result = await client.getPageContent(pageId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── File/Asset Management ───────────────────────────────────────────────────

server.tool(
  "dnn_get_folders",
  "List folders in the DNN file system. Optionally specify a parent folder ID to list subfolders.",
  {
    folderId: z.number().optional().describe("Parent folder ID (omit for root folders)"),
  },
  async ({ folderId }) => {
    const result = await client.getFolders(folderId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_get_folder_content",
  "List files within a specific folder in the DNN file system",
  {
    folderId: z.number().describe("The Folder ID"),
    startIndex: z.number().optional().describe("Start index for pagination (default 0)"),
    numItems: z.number().optional().describe("Number of items to return (default 50)"),
  },
  async ({ folderId, startIndex, numItems }) => {
    const result = await client.getFolderContent(
      folderId,
      startIndex ?? 0,
      numItems ?? 50
    );
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_get_file_details",
  "Get metadata and URL for a specific file by its File ID",
  {
    fileId: z.number().describe("The File ID"),
  },
  async ({ fileId }) => {
    const result = await client.getFileDetails(fileId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── EasyDNNnews ─────────────────────────────────────────────────────────────

server.tool(
  "dnn_easydnnnews_get_articles",
  "List/search EasyDNNnews articles with optional filters for category, date range, and search text. Returns title, summary, full HTML body, author, images, SEO fields, and metadata.",
  {
    categoryId: z.number().optional().describe("Filter by category ID"),
    startDate: z.string().optional().describe("Filter articles published on or after this date (YYYY-MM-DD)"),
    endDate: z.string().optional().describe("Filter articles published on or before this date (YYYY-MM-DD)"),
    searchText: z.string().optional().describe("Search in title, summary, and article body"),
    pageIndex: z.number().optional().describe("Page index for pagination (0-based, default 0)"),
    pageSize: z.number().optional().describe("Number of articles per page (default 25)"),
  },
  async ({ categoryId, startDate, endDate, searchText, pageIndex, pageSize }) => {
    const result = await client.getEasyDnnNewsArticles({
      categoryId,
      startDate,
      endDate,
      searchText,
      pageIndex,
      pageSize,
    });
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_easydnnnews_get_article",
  "Get a single EasyDNNnews article with full detail including HTML body, categories, tags, gallery images, and attached documents. Ideal for migration — returns all related data in one call.",
  {
    articleId: z.number().describe("The Article ID"),
  },
  async ({ articleId }) => {
    const result = await client.getEasyDnnNewsArticle(articleId);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_easydnnnews_get_categories",
  "List all EasyDNNnews categories with hierarchy (parent/child relationships, levels, ordering). Useful for mapping to WordPress categories.",
  {},
  async () => {
    const result = await client.getEasyDnnNewsCategories();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "dnn_easydnnnews_get_tags",
  "List all EasyDNNnews tags with article counts. Useful for mapping to WordPress tags.",
  {},
  async () => {
    const result = await client.getEasyDnnNewsTags();
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  }
);

// ─── Start Server ────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("DNN MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
