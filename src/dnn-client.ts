export interface DnnConfig {
  baseUrl: string;
  username: string;
  password: string;
}

interface JwtTokenResponse {
  accessToken: string;
  displayName: string;
  renewalToken: string;
}

export interface DnnPage {
  TabId: number;
  TabName: string;
  Title: string;
  Description: string;
  Url: string;
  ParentId: number;
  Level: number;
  IsVisible: boolean;
  IsDeleted: boolean;
}

export interface DnnUser {
  UserId: number;
  Username: string;
  DisplayName: string;
  Email: string;
  FirstName: string;
  LastName: string;
  IsDeleted: boolean;
  Authorized: boolean;
  CreatedOnDate: string;
  LastModifiedOnDate: string;
}

export interface DnnRole {
  RoleId: number;
  RoleName: string;
  Description: string;
  IsPublic: boolean;
  AutoAssignment: boolean;
  Status: number;
  RoleGroupId: number;
}

export interface DnnModule {
  ModuleId: number;
  ModuleTitle: string;
  ModuleDefinition: { FriendlyName: string };
  TabModuleId: number;
  IsDeleted: boolean;
}

export interface DnnExtension {
  PackageId: number;
  FriendlyName: string;
  Name: string;
  Version: string;
  Description: string;
  PackageType: string;
  IsInUse: boolean;
}

export interface DnnScheduleItem {
  ScheduleID: number;
  FriendlyName: string;
  TypeFullName: string;
  Enabled: boolean;
  TimeLapse: number;
  TimeLapseMeasurement: string;
  RetryTimeLapse: number;
  RetryTimeLapseMeasurement: string;
  NextStart: string;
}

export class DnnClient {
  private config: DnnConfig;
  private accessToken: string | null = null;
  private renewalToken: string | null = null;

  constructor(config: DnnConfig) {
    this.config = {
      ...config,
      baseUrl: config.baseUrl.replace(/\/+$/, ""),
    };
  }

  private async authenticate(): Promise<void> {
    const response = await fetch(
      `${this.config.baseUrl}/API/JwtAuth/mobile/login`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          u: this.config.username,
          p: this.config.password,
        }),
      }
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `DNN authentication failed (${response.status}): ${text}`
      );
    }

    const data = (await response.json()) as JwtTokenResponse;
    this.accessToken = data.accessToken;
    this.renewalToken = data.renewalToken;
  }

  private async getToken(): Promise<string> {
    if (!this.accessToken) {
      await this.authenticate();
    }
    return this.accessToken!;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    queryParams?: Record<string, string>
  ): Promise<T> {
    const token = await this.getToken();

    let url = `${this.config.baseUrl}${path}`;
    if (queryParams) {
      const params = new URLSearchParams(queryParams);
      url += `?${params.toString()}`;
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    // If unauthorized, try re-authenticating once
    if (response.status === 401) {
      this.accessToken = null;
      const newToken = await this.getToken();
      headers.Authorization = `Bearer ${newToken}`;

      const retryResponse = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!retryResponse.ok) {
        const text = await retryResponse.text();
        throw new Error(`DNN API error (${retryResponse.status}): ${text}`);
      }

      return retryResponse.json() as Promise<T>;
    }

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`DNN API error (${response.status}): ${text}`);
    }

    const contentType = response.headers.get("content-type");
    if (contentType?.includes("application/json")) {
      return response.json() as Promise<T>;
    }
    return (await response.text()) as unknown as T;
  }

  // ─── Pages ───────────────────────────────────────────────────────────

  async getPages(
    parentId: number = -1,
    searchKey: string = ""
  ): Promise<{ Results: DnnPage[]; TotalResults: number }> {
    return this.request("GET", "/API/PersonaBar/Pages/SearchPages", undefined, {
      searchKey,
      parentId: parentId.toString(),
      pageIndex: "0",
      pageSize: "100",
    });
  }

  async getPageDetails(pageId: number): Promise<DnnPage> {
    return this.request("GET", "/API/PersonaBar/Pages/GetPageDetails", undefined, {
      pageId: pageId.toString(),
    });
  }

  async createPage(page: {
    name: string;
    parentId?: number;
    url?: string;
    includeInMenu?: boolean;
  }): Promise<DnnPage> {
    return this.request("POST", "/API/PersonaBar/Pages/SavePageDetails", {
      tabId: 0,
      name: page.name,
      parentId: page.parentId ?? -1,
      url: page.url ?? "",
      includeInMenu: page.includeInMenu ?? true,
      status: "Visible",
    });
  }

  async deletePage(pageId: number): Promise<unknown> {
    return this.request("POST", "/API/PersonaBar/Pages/DeletePage", {
      id: pageId,
    });
  }

  // ─── Users ───────────────────────────────────────────────────────────

  async getUsers(
    searchText: string = "",
    pageIndex: number = 0,
    pageSize: number = 25
  ): Promise<{ Results: DnnUser[]; TotalResults: number }> {
    return this.request("GET", "/API/PersonaBar/Users/GetUsers", undefined, {
      searchText,
      filter: "0",
      pageIndex: pageIndex.toString(),
      pageSize: pageSize.toString(),
    });
  }

  async getUserById(userId: number): Promise<DnnUser> {
    return this.request(
      "GET",
      "/API/PersonaBar/Users/GetUserDetail",
      undefined,
      { userId: userId.toString() }
    );
  }

  async createUser(user: {
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
    authorize?: boolean;
  }): Promise<unknown> {
    return this.request("POST", "/API/PersonaBar/Users/CreateUser", {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      userName: user.username,
      password: user.password,
      authorize: user.authorize ?? true,
      notify: false,
      randomPassword: false,
    });
  }

  async updateUser(user: {
    userId: number;
    firstName?: string;
    lastName?: string;
    displayName?: string;
    email?: string;
  }): Promise<unknown> {
    return this.request("POST", "/API/PersonaBar/Users/UpdateUserBasicInfo", user);
  }

  // ─── Roles ───────────────────────────────────────────────────────────

  async getRoles(
    groupId: number = -1,
    keyword: string = ""
  ): Promise<{ roles: DnnRole[]; totalRecords: number }> {
    return this.request("GET", "/API/PersonaBar/Roles/GetRoles", undefined, {
      groupId: groupId.toString(),
      keyword,
      startIndex: "0",
      pageSize: "100",
    });
  }

  async createRole(role: {
    name: string;
    description?: string;
    isPublic?: boolean;
    groupId?: number;
  }): Promise<unknown> {
    return this.request("POST", "/API/PersonaBar/Roles/SaveRole", {
      id: -1,
      name: role.name,
      description: role.description ?? "",
      isPublic: role.isPublic ?? false,
      groupId: role.groupId ?? -1,
      autoAssign: false,
      isSystem: false,
      status: 1,
    });
  }

  async addUserToRole(
    userId: number,
    roleId: number
  ): Promise<unknown> {
    return this.request("POST", "/API/PersonaBar/Roles/AddUserToRole", {
      userId,
      roleId,
      isAdd: true,
    });
  }

  async removeUserFromRole(
    userId: number,
    roleId: number
  ): Promise<unknown> {
    return this.request("POST", "/API/PersonaBar/Roles/AddUserToRole", {
      userId,
      roleId,
      isAdd: false,
    });
  }

  // ─── Modules ─────────────────────────────────────────────────────────

  async getPageModules(pageId: number): Promise<DnnModule[]> {
    return this.request(
      "GET",
      "/API/PersonaBar/Pages/GetTabModules",
      undefined,
      { tabId: pageId.toString() }
    );
  }

  // ─── Extensions ──────────────────────────────────────────────────────

  async getInstalledExtensions(
    packageType: string = ""
  ): Promise<DnnExtension[]> {
    return this.request(
      "GET",
      "/API/PersonaBar/Extensions/GetInstalledPackages",
      undefined,
      { packageType }
    );
  }

  // ─── Site Settings ───────────────────────────────────────────────────

  async getSiteSettings(): Promise<Record<string, unknown>> {
    return this.request(
      "GET",
      "/API/PersonaBar/SiteSettings/GetSiteSettings",
      undefined,
      { portalId: "0" }
    );
  }

  async updateSiteSetting(
    key: string,
    value: string
  ): Promise<unknown> {
    return this.request(
      "POST",
      "/API/PersonaBar/SiteSettings/UpdateSiteSetting",
      { key, value }
    );
  }

  // ─── Site Info ───────────────────────────────────────────────────────

  async getSiteInfo(): Promise<Record<string, unknown>> {
    return this.request(
      "GET",
      "/API/PersonaBar/SiteSettings/GetPortalSettings",
      undefined,
      { portalId: "0" }
    );
  }

  // ─── Search ──────────────────────────────────────────────────────────

  async search(
    query: string,
    pageIndex: number = 0,
    pageSize: number = 10
  ): Promise<Record<string, unknown>> {
    return this.request("GET", "/API/InternalServices/SearchService/Search", undefined, {
      q: query,
      pageIndex: pageIndex.toString(),
      pageSize: pageSize.toString(),
    });
  }

  // ─── SQL (Admin) ─────────────────────────────────────────────────────

  async runSqlQuery(query: string): Promise<Record<string, unknown>> {
    return this.request("POST", "/API/PersonaBar/SQL/RunQuery", {
      queryText: query,
      connectionStringName: "SiteSqlServer",
    });
  }

  // ─── Task Scheduler ──────────────────────────────────────────────────

  async getScheduleItems(): Promise<{
    Results: DnnScheduleItem[];
    TotalResults: number;
  }> {
    return this.request(
      "GET",
      "/API/PersonaBar/TaskScheduler/GetScheduleItems",
      undefined,
      { serverName: "" }
    );
  }

  async runScheduleItem(scheduleId: number): Promise<unknown> {
    return this.request(
      "POST",
      "/API/PersonaBar/TaskScheduler/RunScheduleItem",
      { scheduleId }
    );
  }

  // ─── Themes ──────────────────────────────────────────────────────────

  async getThemes(level: number = 2): Promise<Record<string, unknown>> {
    return this.request(
      "GET",
      "/API/PersonaBar/Themes/GetThemes",
      undefined,
      { level: level.toString() }
    );
  }

  // ─── Recycle Bin ─────────────────────────────────────────────────────

  async getDeletedPages(): Promise<DnnPage[]> {
    return this.request(
      "GET",
      "/API/PersonaBar/RecycleBin/GetDeletedPageList"
    );
  }

  async restorePage(pageId: number): Promise<unknown> {
    return this.request(
      "POST",
      "/API/PersonaBar/RecycleBin/RestoreTab",
      { tabId: pageId }
    );
  }

  // ─── Security ────────────────────────────────────────────────────────

  async getSecuritySettings(): Promise<Record<string, unknown>> {
    return this.request(
      "GET",
      "/API/PersonaBar/Security/GetBasicLoginSettings"
    );
  }

  // ─── Server Info ─────────────────────────────────────────────────────

  async getServerInfo(): Promise<Record<string, unknown>> {
    return this.request(
      "GET",
      "/API/PersonaBar/Servers/GetServerInfo"
    );
  }

  async getLogFiles(): Promise<string[]> {
    return this.request(
      "GET",
      "/API/PersonaBar/Servers/GetLogFiles"
    );
  }

  // ─── Module Content Extraction ────────────────────────────────────────

  async getModuleContent(
    moduleId: number
  ): Promise<Record<string, unknown>> {
    const result = await this.runSqlQuery(`
      SELECT TOP 1
        h.ItemID,
        h.ModuleID,
        h.Content,
        h.Summary,
        h.StateID,
        h.IsPublished,
        h.CreatedOnDate,
        h.LastModifiedOnDate,
        m.ModuleTitle
      FROM HtmlText h
      INNER JOIN Modules m ON m.ModuleID = h.ModuleID
      WHERE h.ModuleID = ${parseInt(String(moduleId), 10)}
        AND h.IsPublished = 1
      ORDER BY h.LastModifiedOnDate DESC
    `);
    return result;
  }

  async getPageContent(
    pageId: number
  ): Promise<Record<string, unknown>> {
    const result = await this.runSqlQuery(`
      SELECT
        tm.TabID,
        tm.ModuleID,
        m.ModuleTitle,
        md.FriendlyName AS ModuleType,
        h.Content AS HtmlContent,
        h.Summary,
        h.IsPublished,
        h.LastModifiedOnDate,
        tm.ModuleOrder,
        tm.PaneName
      FROM TabModules tm
      INNER JOIN Modules m ON m.ModuleID = tm.ModuleID
      INNER JOIN ModuleDefinitions md ON md.ModuleDefID = m.ModuleDefID
      LEFT JOIN HtmlText h ON h.ModuleID = tm.ModuleID AND h.IsPublished = 1
      WHERE tm.TabID = ${parseInt(String(pageId), 10)}
        AND tm.IsDeleted = 0
      ORDER BY tm.PaneName, tm.ModuleOrder
    `);
    return result;
  }

  // ─── File/Asset Management ────────────────────────────────────────────

  async getFolders(
    folderId?: number
  ): Promise<Record<string, unknown>> {
    const params: Record<string, string> = {
      portalId: "0",
    };
    if (folderId !== undefined) {
      params.parentId = folderId.toString();
    }
    return this.request(
      "GET",
      "/API/PersonaBar/Assets/GetFolders",
      undefined,
      params
    );
  }

  async getFolderContent(
    folderId: number,
    startIndex: number = 0,
    numItems: number = 50
  ): Promise<Record<string, unknown>> {
    return this.request(
      "GET",
      "/API/PersonaBar/Assets/GetFolderContent",
      undefined,
      {
        folderId: folderId.toString(),
        startIndex: startIndex.toString(),
        numItems: numItems.toString(),
      }
    );
  }

  async getFileDetails(fileId: number): Promise<Record<string, unknown>> {
    return this.request(
      "GET",
      "/API/PersonaBar/Assets/GetFileDetails",
      undefined,
      { fileId: fileId.toString() }
    );
  }

  // ─── EasyDNNnews ──────────────────────────────────────────────────────

  async getEasyDnnNewsArticles(options: {
    categoryId?: number;
    startDate?: string;
    endDate?: string;
    searchText?: string;
    pageIndex?: number;
    pageSize?: number;
  } = {}): Promise<Record<string, unknown>> {
    const pageSize = options.pageSize ?? 25;
    const offset = (options.pageIndex ?? 0) * pageSize;

    let whereClause = "WHERE a.HasPermissions = 1 AND a.HideArticle = 0";
    if (options.categoryId) {
      whereClause += ` AND a.ArticleID IN (SELECT ArticleID FROM EasyDNNNewsCategoryList WHERE CategoryID = ${parseInt(String(options.categoryId), 10)})`;
    }
    if (options.startDate) {
      whereClause += ` AND a.PublishDate >= '${options.startDate.replace(/'/g, "''")}'`;
    }
    if (options.endDate) {
      whereClause += ` AND a.PublishDate <= '${options.endDate.replace(/'/g, "''")}'`;
    }
    if (options.searchText) {
      const escaped = options.searchText.replace(/'/g, "''");
      whereClause += ` AND (a.Title LIKE '%${escaped}%' OR a.Summary LIKE '%${escaped}%' OR a.Article LIKE '%${escaped}%')`;
    }

    const result = await this.runSqlQuery(`
      SELECT
        a.ArticleID,
        a.PortalID,
        a.UserID,
        a.Title,
        a.SubTitle,
        a.Summary,
        a.Article,
        a.ArticleImage,
        a.ArticleImageFolder,
        a.DateAdded,
        a.PublishDate,
        a.ExpireDate,
        a.LastModified,
        a.NumberOfViews,
        a.TitleLink,
        a.DetailType,
        a.DetailMediaFile,
        a.MetaTitle,
        a.MetaDecription,
        a.MetaKeywords,
        a.DetailTarget,
        a.CleanArticleData,
        a.ArticleFromRSS,
        a.HasPermissions,
        a.Active,
        a.ShowGallery,
        a.HideArticle,
        a.CFGroupeID,
        u.DisplayName AS AuthorDisplayName,
        u.Username AS AuthorUsername
      FROM EasyDNNNews a
      LEFT JOIN Users u ON u.UserID = a.UserID
      ${whereClause}
      ORDER BY a.PublishDate DESC
      OFFSET ${offset} ROWS
      FETCH NEXT ${pageSize} ROWS ONLY
    `);
    return result;
  }

  async getEasyDnnNewsArticle(
    articleId: number
  ): Promise<Record<string, unknown>> {
    const id = parseInt(String(articleId), 10);

    const [article, categories, tags, gallery, documents] = await Promise.all([
      this.runSqlQuery(`
        SELECT
          a.ArticleID, a.PortalID, a.UserID,
          a.Title, a.SubTitle, a.Summary, a.Article,
          a.ArticleImage, a.ArticleImageFolder,
          a.DateAdded, a.PublishDate, a.ExpireDate, a.LastModified,
          a.NumberOfViews, a.TitleLink,
          a.MetaTitle, a.MetaDecription, a.MetaKeywords,
          a.CleanArticleData, a.ShowGallery,
          a.CFGroupeID,
          u.DisplayName AS AuthorDisplayName,
          u.Username AS AuthorUsername
        FROM EasyDNNNews a
        LEFT JOIN Users u ON u.UserID = a.UserID
        WHERE a.ArticleID = ${id}
      `),
      this.runSqlQuery(`
        SELECT
          cl.CategoryID,
          c.CategoryName,
          c.CategoryURL,
          c.ParentCategory,
          c.Level
        FROM EasyDNNNewsCategoryList cl
        INNER JOIN EasyDNNNewsCategories c ON c.CategoryID = cl.CategoryID
        WHERE cl.ArticleID = ${id}
        ORDER BY c.CategoryName
      `),
      this.runSqlQuery(`
        SELECT DISTINCT t.TagID, t.TagName
        FROM EasyDNNNewsTags t
        INNER JOIN EasyDNNNewsTagsItems ti ON ti.TagID = t.TagID
        WHERE ti.ArticleID = ${id}
        ORDER BY t.TagName
      `),
      this.runSqlQuery(`
        SELECT
          g.ArticleGalleryID,
          g.Title AS GalleryTitle,
          g.GalleryFile,
          g.GalleryFolder,
          g.EasyDNNNewsGalleryOrder
        FROM EasyDNNNewsGallery g
        WHERE g.ArticleID = ${id}
        ORDER BY g.EasyDNNNewsGalleryOrder
      `),
      this.runSqlQuery(`
        SELECT
          d.DocumentID,
          d.DocumentName,
          d.DocumentFile,
          d.DocumentFolder,
          d.DocumentOrder
        FROM EasyDNNNewsDocuments d
        WHERE d.ArticleID = ${id}
        ORDER BY d.DocumentOrder
      `),
    ]);

    return {
      article,
      categories,
      tags,
      gallery,
      documents,
    };
  }

  async getEasyDnnNewsCategories(): Promise<Record<string, unknown>> {
    return this.runSqlQuery(`
      SELECT
        c.CategoryID,
        c.CategoryName,
        c.CategoryURL,
        c.ParentCategory,
        c.Level,
        c.CategoryOrder,
        c.CategoryImage,
        c.HasSubCategory,
        c.NumberOfArticles
      FROM EasyDNNNewsCategories c
      ORDER BY c.Level, c.CategoryOrder, c.CategoryName
    `);
  }

  async getEasyDnnNewsTags(): Promise<Record<string, unknown>> {
    return this.runSqlQuery(`
      SELECT
        t.TagID,
        t.TagName,
        COUNT(ti.ArticleID) AS ArticleCount
      FROM EasyDNNNewsTags t
      LEFT JOIN EasyDNNNewsTagsItems ti ON ti.TagID = t.TagID
      GROUP BY t.TagID, t.TagName
      ORDER BY t.TagName
    `);
  }
}
