app.get("/:productId/:productCatalogueId", async (req, res) => {
  try {
    const params = req.params;
    const [content, getProductCatalogue] = Promise.all([]);
    const content = await contentService.get(contentId);
    const getProductCatalogue = await productCatalogueService.get({
      productId: params.productId,
      productCatalogueId: params.productCatalogueId,
    });

    res.status(200).send(getProductCatalogue);
  } catch (error) {
    res.status(500).send({ message: "internal server error" });
  }
});

// service.ts
async function get({ productId, prpductCatalogueId }) {
  const productCatalogueById = await findByProductId({
    prpductCatalogueId,
    productId,
  });
}
// repository.ts
//
//
function findByProductId({ id, productId }) {
  return db.productCatalouge.find({
    id,
    productId,
  });
}
createIndex(productCatalouge, id, productid);
