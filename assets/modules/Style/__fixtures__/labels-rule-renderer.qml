<qgis version="3.28.0" labelsEnabled="1">
  <renderer-v2 type="RuleRenderer">
    <rules key="r">
      <rule key="a" filter="nature = 'canal'" label="Canal" symbol="0"/>
    </rules>
    <symbols>
      <symbol type="line" name="0">
        <layer class="SimpleLine">
          <Option type="Map">
            <Option name="line_color" value="0,0,255,255" type="QString"/>
            <Option name="line_width" value="1" type="QString"/>
          </Option>
        </layer>
      </symbol>
    </symbols>
  </renderer-v2>
  <labeling type="simple">
    <settings calloutType="simple">
      <text-style fieldName="NOM" fontSize="10" textColor="50,50,50,255" fontFamily="Arial"/>
      <placement placement="2" xOffset="0" yOffset="0" offsetType="0"/>
    </settings>
  </labeling>
</qgis>
