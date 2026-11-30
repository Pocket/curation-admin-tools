import { gql } from '@apollo/client';

/**
 * Turns automatic title and excerpt updates on or off for a Section.
 */
export const updateSectionAutoUpdateTitleAndExcerpt = gql`
  mutation updateSectionAutoUpdateTitleAndExcerpt(
    $data: UpdateSectionAutoUpdateTitleAndExcerptInput!
  ) {
    updateSectionAutoUpdateTitleAndExcerpt(data: $data) {
      externalId
      autoUpdateTitleAndExcerpt
    }
  }
`;
