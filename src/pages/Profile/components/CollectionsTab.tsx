import {useState} from "react";
import {Link} from "react-router";

import {useCatalogCoversQuery, useCatalogsQuery} from "@/api/catalog";
import {IconProfilePlus, IconProfileSwap} from "@/assets/icons";
import {CoverArt} from "@/components";
import {collectionOrder, Events, track} from "@/utils";

import {AddCollectionSheet} from "./AddCollectionSheet";
import styles from "./CollectionsTab.module.scss";

// readOnly is left out when false (its default).
const collectionUrl = (catalogId: string, readOnly: boolean) =>
  `/scrapbooks/${catalogId}?${readOnly ? "readOnly=1&" : ""}type=catalog`;

type CollectionsTabProps = {
  authorId?: string;
  // Set when viewing someone else's profile: read-only, no add/reorder.
  otherId?: string;
};

export const CollectionsTab = ({authorId, otherId}: CollectionsTabProps) => {
  const [isAddOpen, setIsAddOpen] = useState(false);

  const {data: catalogs = []} = useCatalogsQuery({
    authorId: otherId,
    enabled: !!authorId,
  });
  const collections = collectionOrder.sort(
    catalogs
      .map((catalog) => ({
        id: catalog._id || catalog.id || "",
        title: catalog.title || catalog.name || "제목 없는 카탈로그",
        count: catalog.relatedTexts?.length ?? catalog.textCount ?? 0,
      }))
      .filter((catalog) => !!catalog.id),
  );
  const {coverMap} = useCatalogCoversQuery(collections.map(({id}) => id));

  return (
    <div>
      {!otherId && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.action}
            aria-label="목록 추가"
            onClick={() => {
              track(Events.PROFILE_ADD_COLLECTION_PRESSED);
              setIsAddOpen(true);
            }}
          >
            <IconProfilePlus />
          </button>
          <Link
            to="/collections/order"
            className={styles.action}
            aria-label="목록 순서 변경"
          >
            <IconProfileSwap />
          </Link>
        </div>
      )}

      <ul className={styles.grid}>
        {collections.map((collection) => (
          <li key={collection.id}>
            <Link
              to={collectionUrl(collection.id, !!otherId)}
              className={styles.item}
              onClick={() =>
                track(Events.PROFILE_COLLECTION_PRESSED, {
                  collection_id: collection.id,
                  collection_title: collection.title,
                })
              }
            >
              <CoverArt
                cover={coverMap[collection.id]}
                className={styles.cover}
              />
              <span className={styles.text}>
                <span className={styles.title}>{collection.title}</span>
                <span className={styles.count}>{collection.count}글</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {!otherId && (
        <AddCollectionSheet
          open={isAddOpen}
          onClose={() => setIsAddOpen(false)}
        />
      )}
    </div>
  );
};
