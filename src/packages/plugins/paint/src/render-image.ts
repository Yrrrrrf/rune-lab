/** The image and its marks as one PNG, in the image's full size. */
export async function renderImage(
	image: HTMLImageElement,
	marks: SVGSVGElement,
): Promise<Blob> {
	const { naturalWidth: width, naturalHeight: height } = image;
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext("2d")!;
	context.drawImage(image, 0, 0, width, height);

	const copy = marks.cloneNode(true) as SVGSVGElement;
	copy.setAttribute("width", String(width));
	copy.setAttribute("height", String(height));
	copy.removeAttribute("class");
	copy.removeAttribute("style");
	for (const mark of copy.querySelectorAll("g")) mark.removeAttribute("style");
	const layer = new Image();
	layer.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
		new XMLSerializer().serializeToString(copy),
	)}`;
	await layer.decode();
	context.drawImage(layer, 0, 0, width, height);

	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) =>
				blob ? resolve(blob) : reject(new Error("The canvas gave no image.")),
			"image/png",
		),
	);
}
