export const META_QUERY = `
query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    url
    description
    homepageUrl
    stargazerCount
    forkCount
    watchers { totalCount }
    pushedAt
    hasIssuesEnabled
    hasDiscussionsEnabled
    defaultBranchRef { name }
    licenseInfo { spdxId }
    primaryLanguage { name }
    languages(first: 5, orderBy: { field: SIZE, direction: DESC }) {
      totalSize
      edges {
        size
        node { name }
      }
    }
    repositoryTopics(first: 10) {
      nodes { topic { name } }
    }
    latestRelease {
      tagName
      publishedAt
    }
    contributing: object(expression: "HEAD:CONTRIBUTING.md") { oid }
    coc: object(expression: "HEAD:CODE_OF_CONDUCT.md") { oid }
    issueTpl: object(expression: "HEAD:.github/ISSUE_TEMPLATE") { oid }
    readme1: object(expression: "HEAD:README.md") { ... on Blob { text } }
    readme2: object(expression: "HEAD:readme.md") { ... on Blob { text } }
  }
}
`;

export const ISSUES_QUERY = `
query($owner: String!, $name: String!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    issues(first: 100, after: $cursor, orderBy: { field: CREATED_AT, direction: DESC }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number
        title
        state
        createdAt
        closedAt
        author { login }
        authorAssociation
        assignees(first: 5) { nodes { login } }
        labels(first: 5) { nodes { name } }
        comments { totalCount }
        closedByPullRequestsReferences(first: 5) { nodes { number state } }
      }
    }
  }
}
`;

export const PRS_QUERY = `
query($owner: String!, $name: String!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    pullRequests(first: 100, after: $cursor, orderBy: { field: CREATED_AT, direction: DESC }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number
        title
        state
        isDraft
        createdAt
        mergedAt
        closedAt
        author { login }
        authorAssociation
        assignees(first: 5) { nodes { login } }
        labels(first: 5) { nodes { name } }
        comments { totalCount }
        reviews { totalCount }
        closingIssuesReferences(first: 5) { nodes { number state } }
      }
    }
  }
}
`;
