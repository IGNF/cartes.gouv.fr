<?xml version="1.0" encoding="UTF-8"?>
<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc">
  <NamedLayer>
    <Name>symboles</Name>
    <UserStyle>
      <Name>symboles</Name>
      <FeatureTypeStyle>
        <Rule>
          <Name>Point décalé</Name>
          <PointSymbolizer>
            <Graphic>
              <Mark>
                <WellKnownName>square</WellKnownName>
                <Fill>
                  <CssParameter name="fill">#000091</CssParameter>
                </Fill>
              </Mark>
              <Size>10</Size>
              <Displacement>
                <DisplacementX>4</DisplacementX>
                <DisplacementY>-2</DisplacementY>
              </Displacement>
            </Graphic>
          </PointSymbolizer>
        </Rule>
        <Rule>
          <Name>Ligne en tirets</Name>
          <LineSymbolizer>
            <Stroke>
              <CssParameter name="stroke">#e1000f</CssParameter>
              <CssParameter name="stroke-width">2</CssParameter>
              <CssParameter name="stroke-dasharray">6 3</CssParameter>
            </Stroke>
            <PerpendicularOffset>5</PerpendicularOffset>
          </LineSymbolizer>
        </Rule>
        <Rule>
          <Name>Surface hachurée</Name>
          <PolygonSymbolizer>
            <Fill>
              <GraphicFill>
                <Graphic>
                  <Mark>
                    <WellKnownName>shape://slash</WellKnownName>
                    <Stroke>
                      <CssParameter name="stroke">#18753c</CssParameter>
                    </Stroke>
                  </Mark>
                  <Size>8</Size>
                </Graphic>
              </GraphicFill>
            </Fill>
            <Stroke>
              <CssParameter name="stroke">#18753c</CssParameter>
              <CssParameter name="stroke-width">1</CssParameter>
            </Stroke>
          </PolygonSymbolizer>
        </Rule>
      </FeatureTypeStyle>
    </UserStyle>
  </NamedLayer>
</StyledLayerDescriptor>
