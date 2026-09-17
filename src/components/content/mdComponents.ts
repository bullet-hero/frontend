import { MdImage, MdLink, MdTable } from './MdElements'

/** Element overrides for compiled markdown. Everything else is styled by `.markdown`. */
export const mdComponents = {
  a: MdLink,
  table: MdTable,
  img: MdImage,
}
