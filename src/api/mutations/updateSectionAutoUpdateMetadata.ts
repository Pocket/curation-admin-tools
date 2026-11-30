import { gql } from '@apollo/client';

/**
 * Turns automatic metadata updates on or off for a Section.
 */
export const updateSectionAutoUpdateMetadata = gql`
  mutation updateSectionAutoUpdateMetadata(
    $data: UpdateSectionAutoUpdateMetadataInput!
  ) {
    updateSectionAutoUpdateMetadata(data: $data) {
      externalId
      autoUpdateMetadata
    }
  }
`;
