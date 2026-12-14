import React from 'react';
import {
  SolarKnowledgeHubSection,
  type SolarNewsFeedResponse,
  type SolarNewsItem,
} from './SolarKnowledgeHubSection';

export type { SolarNewsFeedResponse, SolarNewsItem };

export const SolarNewsSection: React.FC = () => {
  return <SolarKnowledgeHubSection initialPart="both" showDedicatedPageLink={false} />;
};

export default SolarNewsSection;
