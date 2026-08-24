export type JiraAccessibleResource = {
  id: string;
  url: string;
  name: string;
  scopes: string[];
};

export type JiraTokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
  token_type: string;
};

export type JiraApiIssue = {
  id: string;
  key: string;
  fields: {
    summary: string;
    description?: unknown;
    status: {
      name: string;
      statusCategory?: {
        key: string;
        name: string;
      };
    };
    priority?: {
      name: string;
    };
    project: {
      key: string;
      name: string;
    };
    assignee?: {
      displayName: string | null;
      accountId: string | null;
    } | null;
    created: string;
    updated: string;
    resolutiondate: string | null;
  };
};

export type JiraSearchResponse = {
  issues: JiraApiIssue[];
  nextPageToken?: string;
};
