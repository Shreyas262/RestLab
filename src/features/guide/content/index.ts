import type { GuideTopicSlug } from "../guide-topics";
import {
  Authentication,
  authenticationSections,
} from "./concepts/authentication";
import { Cors, corsSections } from "./concepts/cors";
import { Curl, curlSections } from "./concepts/curl";
import { Headers, headersSections } from "./concepts/headers";
import { HowHttpWorks, howHttpWorksSections } from "./concepts/how-http-works";
import { HttpMethods, httpMethodsSections } from "./concepts/http-methods";
import {
  JsonAndMediaTypes,
  jsonAndMediaTypesSections,
} from "./concepts/json-and-media-types";
import {
  RedirectsAndCaching,
  redirectsAndCachingSections,
} from "./concepts/redirects-and-caching";
import { Rest, restSections } from "./concepts/rest";
import { StatusCodes, statusCodesSections } from "./concepts/status-codes";
import {
  UrlsAndQueryStrings,
  urlsAndQueryStringsSections,
} from "./concepts/urls-and-query-strings";
import { FirstRequest, firstRequestSections } from "./first-request";
import {
  ParametersHeadersBody,
  parametersHeadersBodySections,
} from "./parameters-headers-body";
import {
  ReadingResponses,
  readingResponsesSections,
} from "./reading-responses";
import { SavedTemplates, savedTemplatesSections } from "./saved-templates";
import {
  StrategiesAndCors,
  strategiesAndCorsSections,
} from "./strategies-and-cors";
import type { GuideSection } from "./prose";

interface GuideContent {
  Content: () => React.JSX.Element;
  /** Every h2 of the content, in order. */
  sections: readonly GuideSection[];
}

export const GUIDE_CONTENT: Readonly<Record<GuideTopicSlug, GuideContent>> = {
  "first-request": { Content: FirstRequest, sections: firstRequestSections },
  "parameters-headers-body": {
    Content: ParametersHeadersBody,
    sections: parametersHeadersBodySections,
  },
  "reading-responses": {
    Content: ReadingResponses,
    sections: readingResponsesSections,
  },
  "strategies-and-cors": {
    Content: StrategiesAndCors,
    sections: strategiesAndCorsSections,
  },
  "saved-templates": {
    Content: SavedTemplates,
    sections: savedTemplatesSections,
  },
  "how-http-works": { Content: HowHttpWorks, sections: howHttpWorksSections },
  "urls-and-query-strings": {
    Content: UrlsAndQueryStrings,
    sections: urlsAndQueryStringsSections,
  },
  "http-methods": { Content: HttpMethods, sections: httpMethodsSections },
  "status-codes": { Content: StatusCodes, sections: statusCodesSections },
  headers: { Content: Headers, sections: headersSections },
  "json-and-media-types": {
    Content: JsonAndMediaTypes,
    sections: jsonAndMediaTypesSections,
  },
  rest: { Content: Rest, sections: restSections },
  authentication: { Content: Authentication, sections: authenticationSections },
  cors: { Content: Cors, sections: corsSections },
  "redirects-and-caching": {
    Content: RedirectsAndCaching,
    sections: redirectsAndCachingSections,
  },
  curl: { Content: Curl, sections: curlSections },
};
