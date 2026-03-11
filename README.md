# DNN MCP Server

MCP (Model Context Protocol) server for connecting to any standard DNN (DotNetNuke) 10.0 instance. Provides 34 tools for managing pages, users, roles, content, files, and EasyDNNnews articles.

## Setup

### Prerequisites

- Node.js 18+
- Access to a DNN 10.0 instance with Host/Superuser credentials

### Install & Build

```bash
npm install
npm run build
```

### Configuration

The server requires three environment variables:

| Variable | Description | Example |
|---|---|---|
| `DNN_BASE_URL` | Full URL of your DNN site | `https://mysite.com` |
| `DNN_USERNAME` | Host/Superuser username | `host` |
| `DNN_PASSWORD` | Host/Superuser password | `your-password` |

## Usage

### With Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "dnn": {
      "command": "node",
      "args": ["/path/to/DNN_MCP/dist/index.js"],
      "env": {
        "DNN_BASE_URL": "https://your-dnn-site.com",
        "DNN_USERNAME": "host",
        "DNN_PASSWORD": "your-password"
      }
    }
  }
}
```

### With MCP Inspector (for testing)

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

Then add the environment variables in the Inspector UI before connecting.

### Direct (stdio)

```bash
DNN_BASE_URL=https://your-site.com DNN_USERNAME=host DNN_PASSWORD=pass node dist/index.js
```

## Available Tools (34)

### Pages
- `dnn_search_pages` - Search/list pages
- `dnn_get_page` - Get page details
- `dnn_create_page` - Create a new page
- `dnn_delete_page` - Delete a page (recycle bin)
- `dnn_get_page_modules` - List modules on a page

### Users
- `dnn_search_users` - Search/list users
- `dnn_get_user` - Get user details
- `dnn_create_user` - Create a new user
- `dnn_update_user` - Update user info

### Roles
- `dnn_get_roles` - List security roles
- `dnn_create_role` - Create a new role
- `dnn_add_user_to_role` - Add user to role
- `dnn_remove_user_from_role` - Remove user from role

### Content Extraction (Migration)
- `dnn_get_module_content` - Get HTML content for a module
- `dnn_get_page_content` - Get all content for a page (all modules)

### File/Asset Management
- `dnn_get_folders` - List folders in DNN file system
- `dnn_get_folder_content` - List files in a folder
- `dnn_get_file_details` - Get file metadata and URL

### EasyDNNnews
- `dnn_easydnnnews_get_articles` - List/search articles (with category, date, text filters)
- `dnn_easydnnnews_get_article` - Full article detail (body, categories, tags, gallery, documents)
- `dnn_easydnnnews_get_categories` - All categories with hierarchy
- `dnn_easydnnnews_get_tags` - All tags with article counts

### Site Management
- `dnn_get_site_settings` - Site-wide settings
- `dnn_update_site_setting` - Update a setting
- `dnn_get_site_info` - Portal/site information
- `dnn_get_extensions` - Installed extensions/packages
- `dnn_get_themes` - Available themes/skins
- `dnn_get_security_settings` - Security/login settings

### Server & Admin
- `dnn_get_server_info` - Server info (framework, OS, DB)
- `dnn_get_log_files` - Available log files
- `dnn_get_schedule_items` - Scheduled tasks
- `dnn_run_schedule_item` - Trigger a scheduled task
- `dnn_run_sql` - Run SQL query (Host-level, use with caution)
- `dnn_search` - Search site content

### Recycle Bin
- `dnn_get_deleted_pages` - List deleted pages
- `dnn_restore_page` - Restore a deleted page

## Authentication

The server authenticates via DNN's JWT API (`/API/JwtAuth/mobile/login`). Tokens are automatically renewed on 401 responses. All PersonaBar and SQL tools require Host/Superuser credentials.

## Notes

- **EasyDNNnews tools** use SQL queries under the hood. If EasyDNNnews is not installed, those tools will return SQL errors — this is expected.
- **SQL tool** executes queries directly against the database. Use with caution on production instances.
- **Content extraction tools** query the `HtmlText` table for standard HTML modules. Third-party modules store content in their own tables.
